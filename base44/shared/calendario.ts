const FUSO = 'America/Manaus';
const DURACAO_PADRAO = 60;

export const EVENTOS_URL = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';

export function horarioFim(horario: string, minutos: number) {
  const [h, m] = String(horario || '00:00').slice(0, 5).split(':').map(Number);
  const total = (h || 0) * 60 + (m || 0) + (Number(minutos) || DURACAO_PADRAO);
  const hh = String(Math.floor(total / 60) % 24).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return `${hh}:${mm}:00`;
}

export function montarConvidados(emails: any[]) {
  const unicos: string[] = [];
  emails.forEach((valor) => {
    const email = String(valor || '').trim().toLowerCase();
    if (email && !unicos.includes(email)) unicos.push(email);
  });
  return unicos.map((email) => ({ email }));
}

export async function obterTokenGoogle(base44: any) {
  const conexao = await base44.asServiceRole.connectors
    .getConnection('googlecalendar')
    .catch(() => null);
  return conexao?.accessToken || null;
}

export function corpoEvento(consulta: any, opcoes: any = {}) {
  const inicio = String(consulta.horario || '').slice(0, 5);
  const duracao = Number(consulta.duracao_minutos) || DURACAO_PADRAO;

  const corpo: any = {
    summary: `${consulta.tipo_consulta || 'Consulta'} - ${consulta.paciente_nome || 'Paciente'}`,
    description: [consulta.profissional_nome, consulta.modalidade].filter(Boolean).join(' • '),
    start: { dateTime: `${consulta.data}T${inicio}:00`, timeZone: FUSO },
    end: { dateTime: `${consulta.data}T${horarioFim(inicio, duracao)}`, timeZone: FUSO },
    extendedProperties: { private: { consulta_id: consulta.id } },
  };

  if (opcoes.convidados?.length) corpo.attendees = opcoes.convidados;

  if (opcoes.comMeet) {
    corpo.conferenceData = {
      createRequest: {
        requestId: `consulta-${consulta.id}`,
        conferenceSolutionKey: { type: 'hangoutsMeet' },
      },
    };
  }

  return corpo;
}

/** Procura o evento já criado para a consulta (marcado com consulta_id). */
export async function buscarEventoConsulta(accessToken: string, consultaId: string) {
  const filtro = encodeURIComponent(`consulta_id=${consultaId}`);
  const res = await fetch(`${EVENTOS_URL}?privateExtendedProperty=${filtro}&maxResults=5`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) return null;
  const dados = await res.json().catch(() => null);
  return (dados?.items || [])[0] || null;
}

/**
 * Cria o evento que ocupa o horário do novo agendamento na agenda da clínica.
 * Idempotente: se o evento da consulta já existe, não cria outro.
 */
export async function criarEventoReserva(base44: any, consulta: any) {
  if (!consulta?.id || !consulta.data || !consulta.horario) return null;

  const accessToken = await obterTokenGoogle(base44);
  if (!accessToken) return null;

  const existente = await buscarEventoConsulta(accessToken, consulta.id);
  if (existente) return existente.id;

  const profissional = consulta.profissional_id
    ? await base44.asServiceRole.entities.Profissional.get(consulta.profissional_id).catch(() => null)
    : null;

  const resposta = await fetch(`${EVENTOS_URL}?sendUpdates=none`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(corpoEvento(consulta, { convidados: montarConvidados([profissional?.email]) })),
    signal: AbortSignal.timeout(15000),
  });

  if (!resposta.ok) {
    const detalhe = await resposta.text().catch(() => '');
    throw new Error(`Google Calendar respondeu ${resposta.status}${detalhe ? `: ${detalhe.slice(0, 200)}` : ''}`);
  }

  const evento = await resposta.json().catch(() => null);
  return evento?.id || null;
}

/** Remove da agenda o evento do agendamento (usado quando a consulta é cancelada). */
export async function removerEventoConsulta(base44: any, consulta: any) {
  if (!consulta?.id) return false;

  const accessToken = await obterTokenGoogle(base44);
  if (!accessToken) return false;

  const evento = await buscarEventoConsulta(accessToken, consulta.id);
  if (!evento?.id) return false;

  const resposta = await fetch(`${EVENTOS_URL}/${evento.id}?sendUpdates=all`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(15000),
  });
  return resposta.ok;
}