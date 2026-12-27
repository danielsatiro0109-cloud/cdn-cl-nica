export const APP_BASE_URL = "https://cdnclinicavirtual.base44.app";

export const LINK_CADASTRO_PROFISSIONAL = `${APP_BASE_URL}/seja-profissional`;

export const LINK_CADASTRO_PACIENTE = `${APP_BASE_URL}/seja-paciente`;

export const linkIndicacaoPaciente = (codigo) =>
  codigo ? `${APP_BASE_URL}/indicacao/${encodeURIComponent(codigo)}` : LINK_CADASTRO_PACIENTE;