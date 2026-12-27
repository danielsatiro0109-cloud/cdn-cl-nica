import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { removerEventoConsulta } from '../../shared/calendario.ts';
import { idProfissional } from '../../shared/usuarios.ts';

const PERFIS = ['admin', 'recepcao', 'profissional'];

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!PERFIS.includes(user.role)) {
      return Response.json({ error: 'Sem permissão para alterar a agenda.' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const consultaId = String(body.consulta_id || '').trim();
    if (!consultaId) return Response.json({ error: 'consulta_id é obrigatório' }, { status: 400 });

    const consulta = await base44.asServiceRole.entities.Consulta
      .get(consultaId)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!consulta) return Response.json({ error: 'Consulta não encontrada' }, { status: 404 });

    if (user.role === 'profissional' && (!idProfissional(user) || consulta.profissional_id !== idProfissional(user))) {
      return Response.json({ error: 'Sem permissão para alterar esta consulta.' }, { status: 403 });
    }

    const removido = await removerEventoConsulta(base44, consulta);
    return Response.json({ ok: true, removido });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}