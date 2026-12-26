export const formatarData = (data) => {
  const partes = String(data || "").split("-");
  if (partes.length !== 3) return data || "";
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
};

export const formatarValor = (valor) => `R$ ${Number(valor || 0).toFixed(2).replace(".", ",")}`;

export const numeroWhatsApp = (telefone) => {
  const digitos = String(telefone || "").replace(/\D/g, "");
  if (!digitos) return "";
  if (digitos.startsWith("55") && digitos.length >= 12) return digitos;
  return `55${digitos}`;
};

export const linkWhatsApp = (telefone, texto) => {
  const numero = numeroWhatsApp(telefone);
  if (!numero) return "";
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
};

export const dataHoje = () => new Date().toISOString().split("T")[0];

export const dataAmanha = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split("T")[0];
};

export function textoPagamento(consulta, linkPagamento) {
  const linhas = [
    `Olá, ${consulta.paciente_nome}! 👋 Seu agendamento na Clínica está reservado:`,
    `🩺 Profissional: ${consulta.profissional_nome || "-"}`,
    `📅 ${formatarData(consulta.data)} às ${consulta.horario}`,
    `💰 Valor: ${formatarValor(consulta.valor)}`,
  ];
  if (linkPagamento) {
    linhas.push(`Para confirmar, finalize o pagamento neste link (Pix ou cartão): ${linkPagamento}`);
    linhas.push("Assim que o pagamento for confirmado, enviamos o comprovante e o link da videochamada.");
  } else {
    linhas.push("Para confirmar, finalize o pagamento pelo app da clínica.");
  }
  return linhas.join("\n");
}

export function textoConfirmacao(consulta, codigoUnico) {
  const linhas = [
    `Olá, ${consulta.paciente_nome}! Pagamento confirmado ✅`,
    "Sua consulta está agendada:",
    `🩺 ${consulta.profissional_nome || "-"}`,
    `📅 ${formatarData(consulta.data)} às ${consulta.horario}`,
  ];
  if (consulta.meet_link) linhas.push(`🔗 Link da videochamada: ${consulta.meet_link}`);
  if (codigoUnico) linhas.push(`🧾 Comprovante: código ${codigoUnico}`);
  linhas.push("Até lá! Se precisar remarcar, é só responder esta mensagem.");
  return linhas.join("\n");
}

export function textoLembrete(consulta) {
  const quando = consulta.data === dataHoje() ? "hoje" : "amanhã";
  const base = `Olá, ${consulta.paciente_nome}! Lembrete: sua consulta é ${quando}, ${formatarData(consulta.data)} às ${consulta.horario}, com ${consulta.profissional_nome || "nosso profissional"}.`;
  return consulta.meet_link ? `${base} Link da videochamada: ${consulta.meet_link}` : base;
}