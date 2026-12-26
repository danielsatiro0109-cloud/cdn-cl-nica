import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { vincularProfissionalPorEmail } from '../../shared/usuarios.ts';

const ou404 = (e: any) => (e.status === 404 ? null : Promise.reject(e));

// Somente administrador: aprova cadastros e vincula usuários a profissionais.
export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: any) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const profissionalId = String(body.profissional_id || '').trim();
    const profissional = profissionalId
      ? await base44.asServiceRole.entities.Profissional.get(profissionalId).catch(ou404)
      : null;
    if (profissionalId && !profissional) return Response.json({ error: 'Profissional não encontrado.' }, { status: 404 });

    if (body.acao === 'aprovar') {
      if (!profissional) return Response.json({ error: 'profissional_id é obrigatório' }, { status: 400 });
      await base44.asServiceRole.entities.Profissional.update(profissional.id, { ativo: true });
      const vinculado = await vincularProfissionalPorEmail(base44, profissional.email, profissional.id);
      return Response.json({ ok: true, usuario_vinculado: vinculado });
    }

    if (body.acao === 'vincular_usuario') {
      const userId = String(body.user_id || '').trim();
      const alvo = userId ? await base44.asServiceRole.entities.User.get(userId).catch(ou404) : null;
      if (!alvo) return Response.json({ error: 'Usuário não encontrado.' }, { status: 404 });
      await base44.asServiceRole.entities.User.update(alvo.id, { profissional_id: profissionalId });
      return Response.json({ ok: true });
    }

    return Response.json({ error: 'Ação inválida' }, { status: 400 });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
