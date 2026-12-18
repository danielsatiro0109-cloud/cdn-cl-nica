const FUSO = 'America/Manaus';
const DURACAO_PADRAO = 60;

function horarioFim(horario, minutos) {
  const [h, m] = String(horario || '00:00').slice(0, 5).split(':').map(Number);
  const total = (h || 0) * 60 + (m || 0) + (Number(minutos) || DURACAO_PADRAO);
  const hh = String(Math.floor(total / 60) % 24).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return `${hh}:${mm}:00`;
}

function montarConvidados(emails) {
  const unicos = [];
  emails.forEach((valor) => {
    const email = String(valor || '').trim().toLowerCase();
    if (email && !unicos.includes(email)) unicos.push(email);
  });
  return unicos.map((email) => ({ email }));
}

/**
 * Cria a reunião do Google Meet da consulta e grava o link em Consulta.meet_link.
 * Idempotente: se a consulta já tem link, devolve o existente sem criar outro evento.
 * Lança erro quando não é possível criar — quem chama decide onde registrar o motivo.
 */
export async function criarLinkMeet(base44, consulta) {
  if (!consulta) return null;
  if (consulta.meet_link) return consulta.meet_link;
  if (!consulta.data || !consulta.horario) {
    throw new Error('Consulta sem data ou horário definidos.');
  }

  const conexao = await base44.asServiceRole.connectors
    .getConnection('googlecalendar')
    .catch(() => null);
  const accessToken = conexao?.accessToken;
  if (!accessToken) throw new Error('Google Calendar não está conectado.');

  const [profissional, paciente] = await Promise.all([
    consulta.profissional_id
      ? base44.asServiceRole.entities.Profissional.get(consulta.profissional_id).catch(() => null)
      : null,
    consulta.paciente_id
      ? base44.asServiceRole.entities.Paciente.get(consulta.paciente_id).catch(() => null)
      : null,
  ]);

  const inicio = String(consulta.horario).slice(0, 5);
  const duracao = Number(consulta.duracao_minutos) || DURACAO_PADRAO;

  const resposta = await fetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1&sendUpdates=all',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        summary: `${consulta.tipo_consulta || 'Consulta'} - ${consulta.paciente_nome || 'Paciente'}`,
        description: [consulta.profissional_nome, consulta.modalidade].filter(Boolean).join(' • '),
        start: { dateTime: `${consulta.data}T${inicio}:00`, timeZone: FUSO },
        end: { dateTime: `${consulta.data}T${horarioFim(inicio, duracao)}`, timeZone: FUSO },
        attendees: montarConvidados([profissional?.email, paciente?.email]),
        conferenceData: {
          createRequest: {
            requestId: `consulta-${consulta.id}`,
            conferenceSolutionKey: { type: 'hangoutsMeet' },
          },
        },
      }),
      signal: AbortSignal.timeout(15000),
    }
  );

  if (!resposta.ok) {
    const detalhe = await resposta.text().catch(() => '');
    throw new Error(`Google Calendar respondeu ${resposta.status}${detalhe ? `: ${detalhe.slice(0, 200)}` : ''}`);
  }

  const evento = await resposta.json().catch(() => null);
  const link =
    evento?.hangoutLink ||
    (evento?.conferenceData?.entryPoints || []).find((p) => p.entryPointType === 'video')?.uri ||
    null;
  if (!link) throw new Error('O Google Calendar não retornou link do Meet.');

  await base44.asServiceRole.entities.Consulta.update(consulta.id, { meet_link: link });
  return link;
}

function observacoesComErro(consulta, mensagem) {
  const linha = `Erro ao gerar link do Meet: ${mensagem}`;
  const anterior = String(consulta?.observacoes || '').trim();
  if (anterior.includes(linha)) return anterior;
  return anterior ? `${anterior}\n${linha}` : linha;
}

/**
 * Tenta criar o link do Meet e, se falhar, mantém a consulta como está e
 * registra o motivo em Consulta.observacoes. Retorna { link, erro }.
 */
export async function gerarLinkMeetComRegistro(base44, consulta) {
  try {
    const link = await criarLinkMeet(base44, consulta);
    return { link: link || null, erro: null };
  } catch (error) {
    const observacoes = observacoesComErro(consulta, error.message);
    await base44.asServiceRole.entities.Consulta.update(consulta.id, { observacoes }).catch(() => null);
    return { link: null, erro: error.message };
  }
}