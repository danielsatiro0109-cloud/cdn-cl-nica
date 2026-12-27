import { secrets } from 'base44:runtime';

function lerSecret(nome) {
  try {
    return secrets.get(nome) || '';
  } catch {
    return '';
  }
}

export function onlyDigits(value) {
  return String(value || '').replace(/\D/g, '');
}

export function whatsappNumber(telefone) {
  const digits = onlyDigits(telefone);
  if (!digits) return '';
  if (digits.startsWith('55') && digits.length >= 12) return digits;
  return `55${digits}`;
}

export function linkManual(telefone, texto) {
  const numero = whatsappNumber(telefone);
  if (!numero) return '';
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}

export function formatarValor(valor) {
  return `R$ ${Number(valor || 0).toFixed(2).replace('.', ',')}`;
}

export function formatarData(data) {
  const partes = String(data || '').split('-');
  if (partes.length !== 3) return data || '';
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function linhaConsulta(consulta) {
  const profissional = consulta.profissional_nome ? ` com ${consulta.profissional_nome}` : '';
  return [
    `📅 ${formatarData(consulta.data)} às ${consulta.horario}`,
    `🩺 ${consulta.tipo_consulta || 'Consulta'}${profissional}`,
    `📍 ${consulta.modalidade === 'online' ? 'Online' : 'Presencial'}`,
  ].join('\n');
}

export function textoConfirmacao(consulta, codigoUnico, linkMeet) {
  const linhas = [
    `Olá, ${consulta.paciente_nome}! Seu pagamento foi confirmado e a consulta está garantida. ✅`,
    '',
    linhaConsulta(consulta),
    `💰 ${formatarValor(consulta.valor)}`,
  ];
  if (linkMeet) linhas.push('', `🎥 Link da videochamada: ${linkMeet}`);
  if (codigoUnico) linhas.push('', `Código de identificação: ${codigoUnico}`);
  linhas.push('', 'Qualquer dúvida, é só responder esta mensagem.');
  return linhas.join('\n');
}

export function textoLembrete(consulta, tipo) {
  const quando = tipo === 'lembrete_12h' ? 'daqui a 12 horas' : 'daqui a 3 horas';
  return [
    `Olá, ${consulta.paciente_nome}! Passando para lembrar da sua consulta ${quando}.`,
    '',
    linhaConsulta(consulta),
    '',
    'Se precisar remarcar, fale com a nossa equipe.',
  ].join('\n');
}

// A Meta só entrega mensagem iniciada pela clínica se ela usar um modelo aprovado.
// Parâmetros não podem ficar vazios nem ter quebras de linha.
export function modeloWhatsApp(tipo, consulta, { codigo = '', linkMeet = '' } = {}) {
  const base = [consulta.paciente_nome, formatarData(consulta.data), consulta.horario, consulta.profissional_nome];
  const acesso = linkMeet || (consulta.modalidade === 'online' ? 'link a ser enviado pela clínica' : 'atendimento presencial');
  const params = tipo === 'confirmacao' ? [...base, acesso, codigo] : base;
  return {
    name: tipo === 'confirmacao' ? 'consulta_confirmada' : 'lembrete_consulta',
    language: { code: 'pt_BR' },
    components: [{
      type: 'body',
      parameters: params.map((v) => ({ type: 'text', text: String(v || '-').replace(/\s+/g, ' ').trim() || '-' })),
    }],
  };
}

async function enviarPelaApi(numero, template) {
  const token = lerSecret('WHATSAPP_TOKEN');
  const phoneId = lerSecret('WHATSAPP_PHONE_NUMBER_ID');
  if (!token || !phoneId) return { enviado: false, motivo: 'nao_configurado' };
  if (!numero) return { enviado: false, motivo: 'sem_telefone' };

  try {
    const resposta = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: numero,
        type: 'template',
        template,
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!resposta.ok) {
      const detalhe = await resposta.text();
      return { enviado: false, motivo: 'erro', erro: detalhe.slice(0, 300) };
    }
    return { enviado: true };
  } catch (error) {
    return { enviado: false, motivo: 'erro', erro: String(error?.message || error).slice(0, 300) };
  }
}

export async function enviarMensagemWhatsApp(base44, { consulta, tipo, texto, codigo, linkMeet }) {
  const existente = await base44.asServiceRole.entities.MensagemWhatsApp
    .filter({ consulta_id: consulta.id, tipo }, { limit: 1 })
    .then((pagina) => (pagina?.items || [])[0] || null)
    .catch(() => null);

  if (existente && existente.status === 'enviado') return { enviado: false, motivo: 'ja_enviada' };

  const envio = await enviarPelaApi(
    whatsappNumber(consulta.paciente_telefone),
    modeloWhatsApp(tipo, consulta, { codigo, linkMeet: linkMeet || consulta.meet_link })
  );
  const dados = {
    consulta_id: consulta.id,
    paciente_nome: consulta.paciente_nome,
    telefone: consulta.paciente_telefone,
    tipo,
    texto,
    status: envio.enviado ? 'enviado' : envio.motivo === 'erro' ? 'erro' : 'pendente',
    link_manual: linkManual(consulta.paciente_telefone, texto),
    erro: envio.erro || null,
    enviado_em: envio.enviado ? new Date().toISOString() : null,
  };

  if (existente) {
    await base44.asServiceRole.entities.MensagemWhatsApp.update(existente.id, dados);
  } else {
    await base44.asServiceRole.entities.MensagemWhatsApp.create(dados);
  }

  // Enviada automaticamente: sai da fila manual da Central de Mensagens.
  if (envio.enviado) {
    const marca = tipo === 'confirmacao' ? { mensagem_confirmacao_enviada: true } : { lembrete_enviado: true };
    await base44.asServiceRole.entities.Consulta.update(consulta.id, marca).catch(() => null);
  }

  return { enviado: envio.enviado, motivo: envio.motivo || null };
}