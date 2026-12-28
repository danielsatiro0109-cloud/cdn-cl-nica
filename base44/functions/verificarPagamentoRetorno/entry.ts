import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';
import { appOrigin, mpRequest, firstItem } from '../../shared/mercadopago.ts';
import { enviarComprovanteEmail } from '../../shared/emailPagamento.ts';
import { gerarLinkMeetComRegistro } from '../../shared/meet.ts';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { consulta_id: consultaId } = await req.json().catch(() => ({}));
    if (!consultaId) return Response.json({ error: 'consulta_id é obrigatório' }, { status: 400 });

    const consulta = await base44.asServiceRole.entities.Consulta.get(consultaId)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!consulta) return Response.json({ error: 'Consulta não encontrada' }, { status: 404 });

    let autorizado = ['admin', 'recepcao', 'profissional'].includes(user.role) || consulta.created_by_id === user.id;
    if (!autorizado && user.email) {
      const paciente = firstItem(await base44.asServiceRole.entities.Paciente.filter({ email: user.email }, { limit: 1 }));
      autorizado = Boolean(paciente && consulta.paciente_id === paciente.id);
    }
    if (!autorizado) return Response.json({ error: 'Acesso negado' }, { status: 403 });

    const token = secrets.get('MP_ACCESS_TOKEN');
    if (!token) return Response.json({ error: 'Mercado Pago não configurado' }, { status: 500 });

    const busca = await mpRequest(token, `/v1/payments/search?external_reference=${encodeURIComponent(consulta.id)}&sort=date_created&criteria=desc`);
    const pagamentosMP = Array.isArray(busca?.results) ? busca.results : [];
    const pagamentoMP = pagamentosMP.find((item) =>
      String(item.external_reference || '') === String(consulta.id) &&
      Number(item.transaction_amount) === Number(consulta.valor) &&
      item.currency_id === 'BRL'
    );

    if (!pagamentoMP) {
      return Response.json({ status: 'pendente', consulta: {
        id: consulta.id, tipo_consulta: consulta.tipo_consulta, data: consulta.data,
        horario: consulta.horario, valor: consulta.valor, modalidade: consulta.modalidade,
        meet_link: consulta.meet_link || null,
      } });
    }

    const pagamento = firstItem(await base44.asServiceRole.entities.Pagamento.filter(
      { external_reference: consulta.id }, { sort: '-created_date', limit: 1 }
    ));

    if (pagamentoMP.status === 'approved') {
      if (pagamento) {
        if (pagamento.status !== 'aprovado' || pagamento.payment_id !== String(pagamentoMP.id)) {
          await base44.asServiceRole.entities.Pagamento.update(pagamento.id, {
            status: 'aprovado', payment_id: String(pagamentoMP.id),
          });
        }
      } else {
        await base44.asServiceRole.entities.Pagamento.create({
          consulta_id: consulta.id, paciente_nome: consulta.paciente_nome,
          profissional_id: consulta.profissional_id, profissional_nome: consulta.profissional_nome,
          valor: Number(pagamentoMP.transaction_amount), metodo: pagamentoMP.payment_method_id === 'pix' ? 'pix' : 'cartao',
          status: 'aprovado', payment_id: String(pagamentoMP.id),
          external_reference: consulta.id,
        });
      }

      if (consulta.status !== 'PAGA' && consulta.status !== 'CONCLUIDA') {
        await base44.asServiceRole.entities.Consulta.update(consulta.id, { status: 'PAGA' });
      }

      let linkMeet = consulta.meet_link || null;
      if (!linkMeet && consulta.modalidade === 'online') {
        const resultadoMeet = await gerarLinkMeetComRegistro(base44, consulta).catch(() => null);
        linkMeet = resultadoMeet?.link || null;
      }

      let comprovante = firstItem(await base44.asServiceRole.entities.ComprovanteConsulta.filter(
        { consulta_id: consulta.id }, { limit: 1 }
      ));
      if (!comprovante) {
        const codigoUnico = `PCV-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
        comprovante = await base44.asServiceRole.entities.ComprovanteConsulta.create({
          consulta_id: consulta.id, codigo_unico: codigoUnico,
          qr_code_url: `${appOrigin(req)}/validar/${codigoUnico}`,
          paciente_nome: consulta.paciente_nome, profissional_id: consulta.profissional_id,
          profissional_nome: consulta.profissional_nome, data: consulta.data, horario: consulta.horario,
        });
      }

      await enviarComprovanteEmail(base44, consulta, pagamentoMP).catch(() => null);

      const registroEmail = firstItem(await base44.asServiceRole.entities.Pagamento.filter({payment_id: String(pagamentoMP.id)}, {limit:1}));
      return Response.json({ status: 'aprovado', email_enviado: Boolean(registroEmail?.email_comprovante_enviado_em), consulta: {
        id: consulta.id, tipo_consulta: consulta.tipo_consulta, data: consulta.data,
        horario: consulta.horario, valor: consulta.valor, modalidade: consulta.modalidade,
        meet_link: linkMeet, codigo_comprovante: comprovante?.codigo_unico || null,
      } });
    }

    if (['rejected', 'cancelled'].includes(pagamentoMP.status) && pagamento && pagamento.status !== 'cancelado') {
      await base44.asServiceRole.entities.Pagamento.update(pagamento.id, {
        status: 'cancelado', payment_id: String(pagamentoMP.id),
      });
    }

    return Response.json({ status: pagamentoMP.status === 'rejected' || pagamentoMP.status === 'cancelled' ? 'falha' : 'pendente',
      consulta: { id: consulta.id, tipo_consulta: consulta.tipo_consulta, data: consulta.data,
        horario: consulta.horario, valor: consulta.valor, modalidade: consulta.modalidade,
        meet_link: consulta.meet_link || null } });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}