import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { idProfissional } from '../../shared/usuarios.ts';

const normalizar = (v: unknown) => String(v || '').trim().toLowerCase();

// Chamada após o cadastro de acesso. Usa o e-mail verificado do próprio usuário
// e nunca devolve dados: a resposta é a mesma exista ou não um cadastro.
export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const userId = String(body.user_id || '').trim();
    if (!userId) return Response.json({ ok: true });

    const user = await base44.asServiceRole.entities.User.get(userId)
      .catch((e: any) => (e.status === 404 ? null : Promise.reject(e)));
    if (!user || user.is_verified === false || idProfissional(user)) return Response.json({ ok: true });
    if (user.role && !['user', 'paciente'].includes(user.role)) return Response.json({ ok: true });

    const email = normalizar(user.email);
    const profissionais = await base44.asServiceRole.entities.Profissional.list();
    const profissional = profissionais.find((p: any) => p.ativo !== false && normalizar(p.email) === email);
    if (email && profissional) {
      await base44.asServiceRole.entities.User.update(user.id, { role: 'profissional', profissional_id: profissional.id });
    }
    return Response.json({ ok: true });
  } catch (error: any) {
    console.error('vinculoUsuarioSignup', error.message);
    return Response.json({ ok: false }, { status: 500 });
  }
}
