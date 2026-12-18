const origin =
  typeof window !== "undefined" && window.location?.origin
    ? window.location.origin
    : "https://cdnclinicavirtual.base44.app";

export const APP_BASE_URL = origin;

export const LINK_CADASTRO_PROFISSIONAL = `${APP_BASE_URL}/seja-profissional`;

export const LINK_CADASTRO_PACIENTE = `${APP_BASE_URL}/seja-paciente`;

export const linkIndicacaoPaciente = (codigo) =>
  `${APP_BASE_URL}/seja-paciente${codigo ? `?indicacao=${encodeURIComponent(codigo)}` : ""}`;