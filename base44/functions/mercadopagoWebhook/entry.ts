import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';
import { appOrigin, mpRequest, firstItem } from '../../shared/mercadopago.ts';
import { enviarMensagemWhatsApp, textoConfirmacao } from '../../shared/whatsapp.ts';
import { gerarLinkMeetComRegistro } from '../../shared/meet.ts';
import { ocupantes } from '../../shared/agenda.ts';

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

function comparacaoSegura(a, b) {
  if (a.length !== b.length) return false;
  let diferenca = 0;
  for (let i = 0; i < a.length; i++) diferenca |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diferenca === 0;
}

async function isValidSignature(req, dataId, secret) {
  const { ts, v1 } = parseSignature(req.headers.get('x-signature'));
  if (!ts || !v1) return false;
  const requestId = req.headers.get('x-request-id');
  const manifest = `id:${String(dataId).toLowerCase()};${requestId ? `request-id:${requestId};` : ''}ts:${ts};`;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(manifest));
  const expected = Array.from(new Uint8Array(signature)).map((b) => b.toString(16).padStart(2, '0')).join('');
  return comparacaoSegura(expected, v1);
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
    const query = new URL(req.url).searchParams;
    const type = String(body.type || body.topic || query.get('type') || query.get('topic') || '');
    if (!type.toLowerCase().startsWith('payment')) return Response.json({ ok: true, ignored: true });

    // Falha fechada: sem segredo configurado nada é processado (o Mercado Pago reenvia depois).
    const webhookSecret = readWebhookSecret();
    if (!webhookSecret) return Response.json({ error: 'Webhook não configurado' }, { status: 503 });

    // O id assinado é o da URL; é ele que consultamos.
    const dataId = query.get('data.id');
    if (!dataId || !(await isValidSignature(req, dataId, webhookSecret))) {
      return Response.json({ error: 'Assinatura inválida' }, { status: 401 });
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
    if (jaProcessado?.status === 'aprovado') {
      return Response.json({ ok: true, duplicate: true });
    }

    const consulta = await base44.asServiceRole.entities.Consulta.get(consultaId).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!consulta) return Response.json({ ok: true, ignored: true });

    const pagamento = firstItem(
      await base44.asServiceRole.entities.Pagamento.filter({ external_reference: consultaId }, { sort: '-created_date', limit: 1 })
    );

    if (status === 'approved') {
      const devido = Number(consulta.valor || pagamento?.valor || 0);
      const pago = Number(payment.transaction_amount || 0);
      if (payment.currency_id !== 'BRL' || devido <= 0 || pago + 0.009 < devido) {
        console.warn('Pagamento com valor divergente', { consulta: consulta.id, pagamento: payment.id });
        return Response.json({ ok: true, ignored: true, motivo: 'valor_divergente' });
      }
      const registro = { status: 'aprovado', payment_id: String(payment.id) };
      if (pagamento && pagamento.status !== 'aprovado') {
        await base44.asServiceRole.entities.Pagamento.update(pagamento.id, registro);
      } else if (!pagamento) {
        await base44.asServiceRole.entities.Pagamento.create({
          consulta_id: consulta.id,
          paciente_nome: consulta.paciente_nome,
          profissional_id: consulta.profissional_id,
          profissional_nome: consulta.profissional_nome,
          valor: pago,
          external_reference: consulta.id,
          ...registro,
        });
      }
      // Dinheiro recebido fora de hora: registra o pagamento, mas não confirma a consulta sozinho.
      const encerrada = ['CANCELADA', 'RECUSADA', 'CONCLUIDA'].includes(consulta.status);
      const ocupado = !encerrada && consulta.status !== 'PAGA' &&
        (await ocupantes(base44, consulta)).some((c) => c.status === 'PAGA' || c.status === 'CONCLUIDA');
      if (encerrada || ocupado) {
        const aviso = ocupado
          ? 'ATENÇÃO: pagamento aprovado, mas o horário já foi ocupado. Remarcar ou estornar.'
          : `ATENÇÃO: pagamento aprovado com a consulta ${consulta.status}. Conferir ou estornar.`;
        await base44.asServiceRole.entities.Consulta.update(consulta.id, {
          observacoes: [consulta.observacoes, aviso].filter(Boolean).join('\n'),
        });
        return Response.json({ ok: true, revisar: true });
      }
      if (consulta.status !== 'PAGA') {
        await base44.asServiceRole.entities.Consulta.update(consulta.id, { status: 'PAGA' });
      }
      let linkMeet = consulta.meet_link || null;
      if (!linkMeet) {
        const resultadoMeet = await gerarLinkMeetComRegistro(base44, consulta);
        linkMeet = resultadoMeet.link;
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
      await enviarMensagemWhatsApp(base44, {
        consulta,
        tipo: 'confirmacao',
        texto: textoConfirmacao(consulta, codigoConfirmacao, linkMeet),
        codigo: codigoConfirmacao,
        linkMeet,
      }).catch(() => null);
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