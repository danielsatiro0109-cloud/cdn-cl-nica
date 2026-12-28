import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';
import { appOrigin, mpRequest, firstItem } from '../../shared/mercadopago.ts';
import { usuarioPodeAcessarConsulta } from '../../shared/consultaAccess.ts';

const PIX_EXCLUDED = [
  { id: 'credit_card' },
  { id: 'debit_card' },
  { id: 'ticket' },
  { id: 'atm' },
  { id: 'prepaid_card' },
];

const CARD_EXCLUDED = [
  { id: 'bank_transfer' },
  { id: 'ticket' },
];

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const consultaId = body.consulta_id;
    if (!consultaId) return Response.json({ error: 'consulta_id é obrigatório' }, { status: 400 });
    const metodo = body.metodo === 'cartao' ? 'cartao' : 'pix';

    const consulta = await base44.asServiceRole.entities.Consulta.get(consultaId).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!consulta) return Response.json({ error: 'Consulta não encontrada' }, { status: 404 });

    const autorizado = await usuarioPodeAcessarConsulta(base44, user, consulta);
    if (!autorizado) return Response.json({ error: 'Acesso negado' }, { status: 403 });
    if (consulta.status !== 'AGUARDANDO_PAGAMENTO') {
      return Response.json({ error: 'Consulta não está aguardando pagamento' }, { status: 409 });
    }

    let valor = Number(consulta.valor || 0);
    if (!valor) {
      const servico = firstItem(await base44.entities.Servico.filter({ nome: consulta.tipo_consulta }, { limit: 1 }));
      valor = Number(servico?.valor || 0);
    }
    if (!valor || valor <= 0) {
      return Response.json({ error: 'Valor da consulta indisponível' }, { status: 400 });
    }

    const token = secrets.get('MP_ACCESS_TOKEN');
    if (!token) return Response.json({ error: 'Mercado Pago não configurado' }, { status: 500 });

    const origin = appOrigin(req);

    // Pix é criado diretamente pela API de pagamentos para que o paciente
    // permaneça na CDN e a confirmação possa ser acompanhada em tempo real.
    if (metodo === 'pix') {
      const existente = firstItem(await base44.asServiceRole.entities.Pagamento.filter(
        { external_reference: consulta.id, metodo: 'pix' }, { sort: '-created_date', limit: 1 }
      ));

      if (existente?.payment_id) {
        const pagamentoExistente = await mpRequest(token, `/v1/payments/${encodeURIComponent(existente.payment_id)}`)
          .catch(() => null);
        const dadosPixExistente = pagamentoExistente?.point_of_interaction?.transaction_data;
        if (pagamentoExistente && ['pending', 'in_process'].includes(pagamentoExistente.status) && dadosPixExistente?.qr_code) {
          return Response.json({
            pix: {
              payment_id: String(pagamentoExistente.id),
              status: pagamentoExistente.status,
              qr_code: dadosPixExistente.qr_code,
              qr_code_base64: dadosPixExistente.qr_code_base64 || null,
              ticket_url: dadosPixExistente.ticket_url || null,
            },
          });
        }
        if (pagamentoExistente?.status === 'approved') {
          return Response.json({ status: 'aprovado', payment_id: String(pagamentoExistente.id) });
        }
      }

      const emailPagador = String(body.payer_email || user.email || '').trim();
      if (!emailPagador) return Response.json({ error: 'E-mail do pagador é obrigatório para gerar o Pix' }, { status: 400 });

      const pagamentoPix = await mpRequest(token, '/v1/payments', {
        method: 'POST',
        body: JSON.stringify({
          transaction_amount: Number(valor.toFixed(2)),
          description: `Consulta - ${consulta.profissional_nome || 'Profissional'}`,
          payment_method_id: 'pix',
          payer: { email: emailPagador },
          external_reference: consulta.id,
          notification_url: `${origin}/functions/mercadopagoWebhook`,
        }),
        headers: { 'X-Idempotency-Key': `${consulta.id}-pix-${Date.now()}` },
      });

      const dadosPix = pagamentoPix?.point_of_interaction?.transaction_data;
      if (!pagamentoPix?.id || !dadosPix?.qr_code) {
        return Response.json({ error: 'O Mercado Pago não retornou o QR Code Pix. Tente novamente.' }, { status: 502 });
      }

      await base44.asServiceRole.entities.Pagamento.create({
        consulta_id: consulta.id,
        paciente_nome: consulta.paciente_nome,
        profissional_id: consulta.profissional_id,
        profissional_nome: consulta.profissional_nome,
        valor,
        metodo: 'pix',
        status: pagamentoPix.status === 'approved' ? 'aprovado' : 'pendente',
        payment_id: String(pagamentoPix.id),
        external_reference: consulta.id,
      });

      return Response.json({
        pix: {
          payment_id: String(pagamentoPix.id),
          status: pagamentoPix.status,
          qr_code: dadosPix.qr_code,
          qr_code_base64: dadosPix.qr_code_base64 || null,
          ticket_url: dadosPix.ticket_url || null,
        },
      });
    }

    const preference = {
      items: [
        {
          title: `Consulta - ${consulta.profissional_nome || 'Profissional'}`,
          quantity: 1,
          currency_id: 'BRL',
          unit_price: valor,
        },
      ],
      external_reference: consulta.id,
      back_urls: {
        success: `${origin}/pagamento/sucesso?external_reference=${encodeURIComponent(consulta.id)}`,
        failure: `${origin}/pagamento/falha?external_reference=${encodeURIComponent(consulta.id)}`,
        pending: `${origin}/pagamento/pendente?external_reference=${encodeURIComponent(consulta.id)}`,
      },
      auto_return: 'approved',
      notification_url: `${origin}/functions/mercadopagoWebhook`,
      payment_methods: {
        excluded_payment_types: metodo === 'pix' ? PIX_EXCLUDED : CARD_EXCLUDED,
      },
    };

    const created = await mpRequest(token, '/checkout/preferences', {
      method: 'POST',
      body: JSON.stringify(preference),
      headers: { 'X-Idempotency-Key': `${consulta.id}-${metodo}-${Date.now()}` },
    });

    const initPoint = created?.init_point || created?.sandbox_init_point;
    if (!initPoint) return Response.json({ error: 'Não foi possível gerar o link de pagamento' }, { status: 502 });

    await base44.asServiceRole.entities.Pagamento.create({
      consulta_id: consulta.id,
      paciente_nome: consulta.paciente_nome,
      profissional_id: consulta.profissional_id,
      profissional_nome: consulta.profissional_nome,
      valor,
      metodo,
      status: 'pendente',
      external_reference: consulta.id,
      init_point: initPoint,
    });

    return Response.json({ init_point: initPoint, preference_id: created.id });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}