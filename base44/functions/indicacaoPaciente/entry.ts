import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const lista = (r: any): any[] => Array.isArray(r) ? r : (r?.items || []);

const publicFields = (p) => ({
  id: p.id,
  nome_completo: p.nome_completo,
  especialidade: p.especialidade,
  bio: p.bio,
  foto_url: p.foto_url,
  codigo_indicacao: p.codigo_indicacao,
});

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const codigo = String(body.codigo || '').trim();
    const acao = body.acao || 'vincular';

    let profissional = null;
    if (codigo) {
      const encontrados = await base44.asServiceRole.entities.Profissional.filter(
        { codigo_indicacao: codigo },
        { limit: 1 },
      );
      profissional = lista(encontrados)[0] || null;
      if (!profissional) return Response.json({ error: 'Convite não encontrado' }, { status: 404 });
    }

    if (acao === 'info') {
      if (!profissional) return Response.json({ error: 'codigo é obrigatório' }, { status: 400 });
      return Response.json({ profissional: publicFields(profissional) });
    }

    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    // Gera/recupera o link individual usando o e-mail do cadastro profissional.
    // Não depende de user.data.profissional_id, que pode estar ausente ou desatualizado.
    if (acao === 'meu_link') {
      if (user.role !== 'profissional') {
        return Response.json({ error: 'Apenas profissionais podem gerar link individual.' }, { status: 403 });
      }
      const email = String(user.email || '').trim().toLowerCase();
      if (!email) return Response.json({ error: 'Conta sem e-mail.' }, { status: 400 });
      const encontrados = await base44.asServiceRole.entities.Profissional.filter({ email }, { limit: 2 });
      const profissionais = lista(encontrados);
      if (profissionais.length > 1) {
        return Response.json({ error: 'Há mais de um cadastro profissional com este e-mail. Contate a clínica.' }, { status: 409 });
      }
      profissional = profissionais[0] || null;
      if (!profissional && user.data?.profissional_id) {
        profissional = await base44.asServiceRole.entities.Profissional
          .get(user.data.profissional_id)
          .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      }
      if (!profissional) return Response.json({ error: 'Cadastro profissional não encontrado para este e-mail.' }, { status: 404 });
      if (profissional.ativo === false) return Response.json({ error: 'Cadastro profissional inativo.' }, { status: 403 });
      if (!profissional.codigo_indicacao) {
        const codigoNovo = `pcv-${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
        profissional = await base44.asServiceRole.entities.Profissional.update(profissional.id, {
          codigo_indicacao: codigoNovo,
        });
      }
      return Response.json({ profissional: publicFields(profissional) });
    }

    if (profissional) {
      if (user.role && !['user', 'paciente'].includes(user.role)) {
        return Response.json({ error: 'Use uma conta de paciente para aceitar o convite.' }, { status: 403 });
      }
      const email = String(user.email || '').trim().toLowerCase();
      if (!email) return Response.json({ error: 'Conta sem e-mail.' }, { status: 400 });
      // O cadastro pode ter sido criado antes do acesso. Reutiliza o registro
      // pelo e-mail da conta autenticada, em vez de criar outro pelo created_by.
      const encontrados = await base44.asServiceRole.entities.Paciente.filter({ email }, { limit: 2 });
      const pacientes = lista(encontrados);
      if (pacientes.length > 1) return Response.json({ error: 'Cadastro duplicado. Contate a clínica.' }, { status: 409 });
      let paciente = pacientes[0];
      if (paciente) {
        const ids = new Set([...(paciente.profissional_ids || []), profissional.id]);
        await base44.asServiceRole.entities.Paciente.update(paciente.id, { profissional_ids: [...ids] });
      } else {
        paciente = await base44.asServiceRole.entities.Paciente.create({
          nome_completo: user.full_name || email, email,
          telefone: user.data?.telefone || 'não informado', profissional_ids: [profissional.id],
        });
      }
      await base44.asServiceRole.entities.User.update(user.id, {
        data: { ...(user.data || {}), paciente_id: paciente.id, profissional_id: user.data?.profissional_id || profissional.id },
        role: 'paciente',
      });
    }

    if (acao === 'vincular') {
      if (!profissional) return Response.json({ error: 'codigo é obrigatório' }, { status: 400 });
      return Response.json({ profissional: publicFields(profissional) });
    }

    // Portal do paciente: somente o profissional que o indicou e as consultas dele com esse profissional.
    let profissionalId = profissional?.id || user.data?.profissional_id || user.profissional_id || null;
    // O vínculo principal também pode estar salvo no cadastro do paciente,
    // mesmo quando o campo profissional_id da conta ainda está vazio.
    if (!profissionalId) {
      const email = String(user.email || '').trim().toLowerCase();
      if (email) {
        const encontradosPaciente = await base44.asServiceRole.entities.Paciente.filter({ email }, { limit: 10 });
        const pacientes = lista(encontradosPaciente);
        const pacienteVinculado = pacientes.find((item) =>
          item.id === user.data?.paciente_id || item.id === user.paciente_id
        ) || pacientes[0] || null;
        const idsVinculados = Array.isArray(pacienteVinculado?.profissional_ids)
          ? pacienteVinculado.profissional_ids.filter(Boolean)
          : [];
        profissionalId = idsVinculados[0] || null;
      }
    }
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
      consultas: lista(consultas),
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}