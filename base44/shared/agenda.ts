// Regras de agenda usadas no agendamento, no checkout e no webhook.
const STATUS_BLOQUEIA = ['SOLICITADA', 'AGUARDANDO_PAGAMENTO', 'PAGA', 'CONCLUIDA'];
const JANELA_PENDENTE_MS = 30 * 60 * 1000;
const FUSO_CUIABA = '-04:00';

const paraMinutos = (hora: unknown) => {
  const [h, m] = String(hora || '00:00').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

export const inicioConsulta = (data: string, horario: string) =>
  Date.parse(`${data}T${String(horario).slice(0, 5)}:00${FUSO_CUIABA}`);

// Outras consultas do mesmo profissional que ocupam, mesmo em parte, o intervalo desta.
export async function ocupantes(base44: any, consulta: any) {
  const encontradas = await base44.asServiceRole.entities.Consulta.filter(
    { profissional_id: consulta.profissional_id, data: consulta.data },
    { limit: 200 }
  );
  const lista = Array.isArray(encontradas) ? encontradas : (encontradas?.items || []);
  const inicio = paraMinutos(consulta.horario);
  const fim = inicio + Number(consulta.duracao_minutos || 30);
  return lista.filter((c: any) => {
    if (c.id === consulta.id || !STATUS_BLOQUEIA.includes(c.status)) return false;
    if (c.status === 'AGUARDANDO_PAGAMENTO' && Date.now() - new Date(c.created_date).getTime() >= JANELA_PENDENTE_MS) return false;
    const outroInicio = paraMinutos(c.horario);
    return outroInicio < fim && inicio < outroInicio + Number(c.duracao_minutos || 30);
  });
}
