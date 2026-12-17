// Vincula um cadastro ao usuário do app já existente com o mesmo e-mail,
// aplicando o papel e o vínculo usados pelas regras de acesso.
// (Novos usuários entram em Usuários do app pelo cadastro de acesso do app.)
export async function vincularUsuario(base44: any, { email, role, dados }: { email: string; role: string; dados: Record<string, any> }) {
  const emailNorm = String(email || '').trim().toLowerCase();
  if (!emailNorm) return null;

  const users = await base44.asServiceRole.entities.User.list();
  const usuario = users.find((u: any) => String(u.email || '').trim().toLowerCase() === emailNorm) || null;
  if (!usuario) return null;

  await base44.asServiceRole.entities.User.update(usuario.id, {
    role,
    data: { ...(usuario.data || {}), ...dados },
  });

  return usuario;
}