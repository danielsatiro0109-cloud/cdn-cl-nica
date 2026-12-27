import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { gerarLinkMeetComRegistro } from '../../shared/meet.ts';
import { idProfissional } from '../../shared/usuarios.ts';

const primeiro = (resultado) => (Array.isArray(resultado) ? resultado[0] : resultado?.items?.[0]) || null;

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

    if (!['admin', 'recepcao', 'profissional'].includes(user.role)) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (user.role === 'profissional') {
      let profissionalId = idProfissional(user);
      if (!profissionalId) {
        const encontrado = primeiro(
          await base44.asServiceRole.entities.Profissional.filter({ email: user.email })
        );
        profissionalId = encontrado?.id || '';
      }
      if (!profissionalId || consulta.profissional_id !== profissionalId) {
        return Response.json({ error: 'Forbidden' }, { status: 403 });
      }
    }

    const resultado = await gerarLinkMeetComRegistro(base44, consulta);
    if (!resultado.link) {
      return Response.json({ error: resultado.erro || 'Não foi possível gerar o link.' }, { status: 502 });
    }
    return Response.json({ meet_link: resultado.link });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}