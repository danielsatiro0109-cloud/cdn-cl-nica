const MP_API = "https://api.mercadopago.com";
const FALLBACK_ORIGIN = "https://cdnclinicavirtual.base44.app";

export function appOrigin(req) {
  // Só o cabeçalho definido pelo servidor: "origin" é controlado por quem chama.
  const header = req.headers.get("X-Base44-App-Url");
  return (header || FALLBACK_ORIGIN).replace(/\/$/, "");
}

export async function mpRequest(token, path, init = {}) {
  const res = await fetch(`${MP_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
    signal: AbortSignal.timeout(15000),
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }
  if (!res.ok) {
    const error = new Error(data?.message || `Mercado Pago respondeu ${res.status}`);
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data;
}

export function firstItem(result) {
  if (!result) return null;
  if (Array.isArray(result)) return result[0] || null;
  return (result.items || [])[0] || null;
}