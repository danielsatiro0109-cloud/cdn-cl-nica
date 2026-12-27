export const idProfissional = (user: any): string => user?.profissional_id || user?.data?.profissional_id || '';

const normalizar = (v: unknown) => String(v || '').trim().toLowerCase();

// Vincula o usuário (mesmo e-mail) a um cadastro profissional aprovado.
// Só promove quem ainda é paciente ou sem papel: nunca altera admin ou recepção.
export async function vincularProfissionalPorEmail(base44: any, email: string, profissionalId: string) {
  const alvo = normalizar(email);
  if (!alvo) return false;

  const users = await base44.asServiceRole.entities.User.list();
  const usuario = users.find((u: any) => normalizar(u.email) === alvo);
  if (!usuario || usuario.is_verified === false) return false;
  if (usuario.role && !['user', 'paciente', 'profissional'].includes(usuario.role)) return false;
  const atual = idProfissional(usuario);
  if (usuario.role === 'profissional' && atual && atual !== profissionalId) return false;

  await base44.asServiceRole.entities.User.update(usuario.id, { role: 'profissional', profissional_id: profissionalId });
  return true;
}

export const contaDesativada = (user: any): boolean =>
  user?.role === 'inativo' || user?.ativo === false || user?.data?.ativo === false;
