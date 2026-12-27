import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const publicFields = (p) => ({
  id: p.id,
  nome_completo: p.nome_completo,
  especialidade: p.especialidade,
  bio: p.bio,
  foto_url: p.foto_url,
});

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const codigo = String(body.codigo || '').trim();
    const acao = body.acao || 'vincular';

    let profissional = null;
    if (codigo) {
      const { items } = await base44.asServiceRole.entities.Profissional.filter(
        { codigo_indicacao: codigo },
        { limit: 1 },
      );
      profissional = items?.[0] || null;
      if (!profissional) return Response.json({ error: 'Convite não encontrado' }, { status: 404 });
    }

    if (acao === 'info') {
      if (!profissional) return Response.json({ error: 'codigo é obrigatório' }, { status: 400 });
      return Response.json({ profissional: publicFields(profissional) });
    }

    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    // Vincula o paciente ao profissional que o indicou (uma única vez por convite aberto).
    if (profissional) {
      // Quem se cadastra pelo convite entra como paciente da clínica.
      await base44.asServiceRole.entities.User.update(user.id, {
        data: { ...(user.data || {}), profissional_id: user.data?.profissional_id || profissional.id },
        role: !user.role || user.role === 'user' ? 'paciente' : user.role,
      });

      const { items: pacientes } = await base44.asServiceRole.entities.Paciente.filter(
        { created_by_id: user.id },
        { limit: 1 },
      );
      const paciente = pacientes?.[0];
      if (paciente) {
        const ids = new Set([...(paciente.profissional_ids || []), profissional.id]);
        await base44.asServiceRole.entities.Paciente.update(paciente.id, {
          profissional_ids: [...ids],
        });
      } else {
        await base44.asServiceRole.entities.Paciente.create({
          nome_completo: user.full_name || user.email,
          email: user.email,
          telefone: user.data?.telefone || 'não informado',
          profissional_ids: [profissional.id],
        });
      }
    }

    if (acao === 'vincular') {
      if (!profissional) return Response.json({ error: 'codigo é obrigatório' }, { status: 400 });
      return Response.json({ profissional: publicFields(profissional) });
    }

    // Portal do paciente: somente o profissional que o indicou e as consultas dele com esse profissional.
    const profissionalId = profissional?.id || user.data?.profissional_id || null;
    if (!profissional) {
      profissional = profissionalId
        ? await base44.asServiceRole.entities.Profissional.get(profissionalId).catch((e) => (e.status === 404 ? null : Promise.reject(e)))
        : null;
    }

    const consultas = profissionalId
      ? await base44.asServiceRole.entities.Consulta.filter(
          { created_by_id: user.id, profissional_id: profissionalId },
          { sort: '-data', limit: 50 },
        )
      : { items: [] };

    return Response.json({
      profissional: profissional ? publicFields(profissional) : null,
      consultas: consultas.items || [],
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}