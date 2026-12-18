import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { criarLinkMeet } from '../../shared/meet.ts';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { consulta_id } = await req.json().catch(() => ({}));
    if (!consulta_id) return Response.json({ error: 'consulta_id é obrigatório' }, { status: 400 });

    const consulta = await base44.asServiceRole.entities.Consulta
      .get(consulta_id)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!consulta) return Response.json({ error: 'Consulta não encontrada' }, { status: 404 });

    const profissionalId = user?.data?.profissional_id;
    const permitido =
      user.role === 'admin' ||
      user.role === 'recepcao' ||
      (profissionalId && consulta.profissional_id === profissionalId);
    if (!permitido) return Response.json({ error: 'Forbidden' }, { status: 403 });

    const meet_link = await criarLinkMeet(base44, consulta);
    return Response.json({ meet_link: meet_link || null });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}