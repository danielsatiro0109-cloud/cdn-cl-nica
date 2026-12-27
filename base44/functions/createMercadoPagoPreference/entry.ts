import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';
import { appOrigin, mpRequest, firstItem } from '../../shared/mercadopago.ts';
import { idProfissional, contaDesativada } from '../../shared/usuarios.ts';
import { inicioConsulta, ocupantes } from '../../shared/agenda.ts';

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

    if (contaDesativada(user)) return Response.json({ error: 'Seu acesso está desativado.' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const consultaId = body.consulta_id;
    if (!consultaId) return Response.json({ error: 'consulta_id é obrigatório' }, { status: 400 });
    const metodo = body.metodo === 'cartao' ? 'cartao' : 'pix';

    const consulta = await base44.asServiceRole.entities.Consulta.get(consultaId).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!consulta) return Response.json({ error: 'Consulta não encontrada' }, { status: 404 });

    const ehEquipe = user.role === 'admin' || user.role === 'recepcao' ||
      (user.role === 'profissional' && Boolean(idProfissional(user)) && consulta.profissional_id === idProfissional(user));
    let autorizado = ehEquipe || consulta.created_by_id === user.id;
    if (!autorizado) {
      const paciente = firstItem(await base44.asServiceRole.entities.Paciente.filter({ email: user.email }, { limit: 1 }));
      autorizado = Boolean(paciente && consulta.paciente_id && consulta.paciente_id === paciente.id);
    }
    if (!autorizado) return Response.json({ error: 'Acesso negado' }, { status: 403 });
    if (consulta.status !== 'AGUARDANDO_PAGAMENTO') {
      return Response.json({ error: 'Consulta não está aguardando pagamento' }, { status: 409 });
    }

    if (inicioConsulta(consulta.data, consulta.horario) <= Date.now()) {
      return Response.json({ error: 'O horário desta consulta já passou. Faça um novo agendamento.' }, { status: 409 });
    }
    if ((await ocupantes(base44, consulta)).length) {
      return Response.json({ error: 'A reserva expirou e o horário foi ocupado. Faça um novo agendamento.' }, { status: 409 });
    }
    const aprovado = firstItem(await base44.asServiceRole.entities.Pagamento.filter({ consulta_id: consulta.id, status: 'aprovado' }, { limit: 1 }));
    if (aprovado) return Response.json({ error: 'Esta consulta já tem um pagamento aprovado.' }, { status: 409 });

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
        success: `${origin}/pagamento/sucesso`,
        failure: `${origin}/pagamento/falha`,
        pending: `${origin}/pagamento/pendente`,
      },
      auto_return: 'approved',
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