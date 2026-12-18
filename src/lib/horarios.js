export const DIAS_SEMANA = ["domingo", "segunda", "terca", "quarta", "quinta", "sexta", "sabado"];

export const STATUS_BLOQUEIA = ["SOLICITADA", "AGUARDANDO_PAGAMENTO", "PAGA", "CONCLUIDA"];

const JANELA_PENDENTE_MS = 30 * 60 * 1000;

const paraMinutos = (hora) => {
  const [h, m] = String(hora || "00:00").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};

const paraHora = (minutos) =>
  `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;

export function horariosDoDia(disponibilidades, dataStr, duracaoMinutos = 30) {
  if (!dataStr) return [];
  const dia = DIAS_SEMANA[new Date(`${dataStr}T00:00`).getDay()];
  const doProfissional = (disponibilidades || []).filter((d) => d.dia_semana === dia);
  const blocos = doProfissional.length
    ? doProfissional
    : dia === "sabado" || dia === "domingo"
      ? []
      : [{ horario_inicio: "08:00", horario_fim: "18:00" }];

  const duracao = Number(duracaoMinutos || 30) || 30;
  const slots = [];
  blocos.forEach((bloco) => {
    const inicio = paraMinutos(bloco.horario_inicio);
    const fim = paraMinutos(bloco.horario_fim);
    for (let t = inicio; t + duracao <= fim; t += duracao) slots.push(paraHora(t));
  });
  return [...new Set(slots)].sort();
}

export function horarioBloqueado(consulta) {
  if (!STATUS_BLOQUEIA.includes(consulta?.status)) return false;
  if (consulta.status !== "AGUARDANDO_PAGAMENTO") return true;
  const criado = new Date(consulta.created_date).getTime();
  return Number.isFinite(criado) ? Date.now() - criado < JANELA_PENDENTE_MS : true;
}