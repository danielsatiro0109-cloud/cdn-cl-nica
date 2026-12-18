const FUSO = 'America/Manaus';

function horarioFim(horario, minutos) {
  const [h, m] = String(horario || '00:00').slice(0, 5).split(':').map(Number);
  const total = (h || 0) * 60 + (m || 0) + (Number(minutos) || 60);
  const hh = String(Math.floor(total / 60) % 24).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return `${hh}:${mm}:00`;
}

/**
 * Cria a reunião do Google Meet da consulta online e grava o link em Consulta.meet_link.
 * Idempotente: se a consulta já tem link, devolve o existente sem criar outra reunião.
 * Retorna o link ou null quando não é possível gerar.
 */
export async function criarLinkMeet(base44, consulta) {
  if (!consulta || consulta.modalidade !== 'online') return null;
  if (!consulta.data || !consulta.horario) return null;
  if (consulta.meet_link) return consulta.meet_link;

  const conexao = await base44.asServiceRole.connectors
    .getConnection('googlecalendar')
    .catch(() => null);
  const accessToken = conexao?.accessToken;
  if (!accessToken) return null;

  const inicio = String(consulta.horario).slice(0, 5);
  const resposta = await fetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        summary: `Consulta online - ${consulta.paciente_nome || 'Paciente'}`,
        description: [consulta.tipo_consulta, consulta.profissional_nome].filter(Boolean).join(' • '),
        start: { dateTime: `${consulta.data}T${inicio}:00`, timeZone: FUSO },
        end: { dateTime: `${consulta.data}T${horarioFim(inicio, consulta.duracao_minutos)}`, timeZone: FUSO },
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

  if (!resposta.ok) return null;
  const evento = await resposta.json().catch(() => null);
  const link =
    evento?.hangoutLink ||
    (evento?.conferenceData?.entryPoints || []).find((p) => p.entryPointType === 'video')?.uri ||
    null;
  if (!link) return null;

  await base44.asServiceRole.entities.Consulta.update(consulta.id, { meet_link: link });
  return link;
}