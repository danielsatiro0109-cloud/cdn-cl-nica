import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';
import { appOrigin, mpRequest, firstItem } from '../../shared/mercadopago.ts';
import { enviarComprovanteEmail } from '../../shared/emailPagamento.ts';
import { notificarAnamnese } from '../../shared/notificarAnamnese.ts';
import { gerarLinkMeetComRegistro } from '../../shared/meet.ts';

function parseSignature(header) {
  const parts = {};
  String(header || '').split(',').forEach((chunk) => {
    const index = chunk.indexOf('=');
    if (index === -1) return;
    const key = chunk.slice(0, index).trim();
    const value = chunk.slice(index + 1).trim();
    if (key) parts[key] = value;
  });
  return parts;
}

async function isValidSignature(req, dataId, secret) {
  const { ts, v1 } = parseSignature(req.headers.get('x-signature'));
  if (!ts || !v1) return false;
  const requestId = req.headers.get('x-request-id') || '';
  const manifest = `id:${String(dataId).toLowerCase()};request-id:${requestId};ts:${ts};`;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(manifest));
  const expected = Array.from(new Uint8Array(signature)).map((b) => b.toString(16).padStart(2, '0')).join('');
  return expected === v1;
}

function readWebhookSecret() {
  try {
    return secrets.get('MP_WEBHOOK_SECRET') || '';
  } catch {
    return '';
  }
}

export default async function (req) {
  try {
    const body = await req.json().catch(() => ({}));
    const type = String(body.type || body.topic || '');
    const dataId = body?.data?.id || body?.resource;
    if (!dataId || !type.toLowerCase().startsWith('payment')) {
      return Response.json({ ok: true, ignored: true });
    }

    const webhookSecret = readWebhookSecret();
    if (webhookSecret) {
      const valid = await isValidSignature(req, dataId, webhookSecret);
      if (!valid) return Response.json({ error: 'Assinatura inválida' }, { status: 401 });
    }

    const token = secrets.get('MP_ACCESS_TOKEN');
    if (!token) return Response.json({ error: 'Mercado Pago não configurado' }, { status: 500 });

    const payment = await mpRequest(token, `/v1/payments/${encodeURIComponent(dataId)}`);
    const status = payment?.status;
    const consultaId = payment?.external_reference;
    if (!consultaId) return Response.json({ ok: true, ignored: true });

    const base44 = createClientFromRequest(req);

    const jaProcessado = firstItem(
      await base44.asServiceRole.entities.Pagamento.filter({ payment_id: String(payment.id) }, { limit: 1 })
    );
    if (jaProcessado?.status === 'aprovado' && jaProcessado?.email_comprovante_enviado_em) {
      return Response.json({ ok: true, duplicate: true });
    }

    const consulta = await base44.asServiceRole.entities.Consulta.get(consultaId).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!consulta) return Response.json({ ok: true, ignored: true });

    const pagamento = firstItem(
      await base44.asServiceRole.entities.Pagamento.filter({ external_reference: consultaId }, { sort: '-created_date', limit: 1 })
    );

    if (status === 'approved') {
      if (Number(payment.transaction_amount) !== Number(consulta.valor) || payment.currency_id !== 'BRL') return Response.json({error:'Valor divergente'}, {status:400});
      if (!pagamento) {
        await base44.asServiceRole.entities.Pagamento.create({consulta_id: consulta.id, paciente_nome: consulta.paciente_nome, profissional_id: consulta.profissional_id, profissional_nome: consulta.profissional_nome, valor: Number(payment.transaction_amount), metodo: payment.payment_method_id === 'pix' ? 'pix' : 'cartao', status:'aprovado', payment_id:String(payment.id), external_reference:consulta.id});
      }
      if (pagamento && pagamento.status !== 'aprovado') {
        await base44.asServiceRole.entities.Pagamento.update(pagamento.id, {
          status: 'aprovado',
          payment_id: String(payment.id),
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
      const comprovante = firstItem(
        await base44.asServiceRole.entities.ComprovanteConsulta.filter({ consulta_id: consulta.id }, { limit: 1 })
      );
      let codigoConfirmacao = comprovante?.codigo_unico || '';
      if (!comprovante) {
        const codigoUnico = `PCV-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
        codigoConfirmacao = codigoUnico;
        await base44.asServiceRole.entities.ComprovanteConsulta.create({
          consulta_id: consulta.id,
          codigo_unico: codigoUnico,
          qr_code_url: `${appOrigin(req)}/validar/${codigoUnico}`,
          paciente_nome: consulta.paciente_nome,
          profissional_id: consulta.profissional_id,
          profissional_nome: consulta.profissional_nome,
          data: consulta.data,
          horario: consulta.horario,
        });
      }
      await notificarAnamnese(base44, consulta).catch(() => null);
      await enviarComprovanteEmail(base44, consulta, payment).catch(() => null);
    } else if (status === 'rejected' || status === 'cancelled') {
      if (pagamento && pagamento.status !== 'cancelado') {
        await base44.asServiceRole.entities.Pagamento.update(pagamento.id, {
          status: 'cancelado',
          payment_id: String(payment.id),
        });
      }
    }

    return Response.json({ ok: true, status });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}