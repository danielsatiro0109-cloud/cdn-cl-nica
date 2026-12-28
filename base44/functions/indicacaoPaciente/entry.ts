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

    if (acao === 'catalogo') {
      const profissionais: any[] = [];
      for (let offset = 0; ; offset += 100) {
        const pagina = lista(await base44.asServiceRole.entities.Profissional.filter({ ativo: true }, { limit: 100, skip: offset }));
        profissionais.push(...pagina.map(p => ({ id: p.id, nome_completo: p.nome_completo, especialidade: p.especialidade, bio: p.bio, foto_url: p.foto_url, valor_consulta: p.valor_consulta })));
        if (pagina.length < 100) break;
      }
      return Response.json({ profissionais });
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

    if (acao === 'escolher') {
      if (!['user', 'paciente'].includes(user.role)) return Response.json({ error: 'Use uma conta de paciente.' }, { status: 403 });
      const id = String(body.profissional_id || '').trim();
      if (!id) return Response.json({ error: 'Selecione um profissional.' }, { status: 400 });
      profissional = await base44.asServiceRole.entities.Profissional.get(id).catch(() => null);
      if (!profissional || profissional.ativo !== true) return Response.json({ error: 'Profissional indisponível.' }, { status: 404 });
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
      const ehIndicacao = !!codigo && acao !== 'escolher';
      if (paciente?.profissional_indicacao_id && ehIndicacao && paciente.profissional_indicacao_id !== profissional.id) {
        return Response.json({ error: 'Este cadastro já está vinculado por indicação a outro profissional. Solicite à clínica a conferência do vínculo.' }, { status: 409 });
      }
      if (paciente) {
        const ids = new Set([...(Array.isArray(paciente.profissional_ids) ? paciente.profissional_ids : []), profissional.id]);
        paciente = await base44.asServiceRole.entities.Paciente.update(paciente.id, {
          profissional_ids: [...ids],
          user_id: user.id,
          ...(ehIndicacao ? { profissional_indicacao_id: paciente.profissional_indicacao_id || profissional.id } : {}),
        });
      } else {
        paciente = await base44.asServiceRole.entities.Paciente.create({
          nome_completo: user.full_name || email, email,
          telefone: user.data?.telefone || 'não informado', user_id: user.id,
          profissional_ids: [profissional.id],
          ...(ehIndicacao ? { profissional_indicacao_id: profissional.id } : {}),
        });
      }
      await base44.asServiceRole.entities.User.update(user.id, {
        data: { ...(user.data || {}), paciente_id: paciente.id, ...(ehIndicacao ? { profissional_id: profissional.id } : acao === 'escolher' ? { profissional_id: profissional.id } : {}) },
        role: 'paciente',
      });
    }

    if (acao === 'vincular' || acao === 'escolher') {
      if (!profissional) return Response.json({ error: 'Profissional obrigatório' }, { status: 400 });
      return Response.json({ profissional: publicFields(profissional) });
    }

    // Portal do paciente: listar todas as consultas vinculadas ao cadastro do paciente,
    // independentemente de quem realizou o agendamento ou de qual profissional atenderá.
    const emailPaciente = String(user.email || '').trim().toLowerCase();
    const pacientePorId = user.data?.paciente_id || user.paciente_id || null;
    let pacienteVinculado = null;

    if (pacientePorId) {
      pacienteVinculado = await base44.asServiceRole.entities.Paciente.get(pacientePorId)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    }
    if (!pacienteVinculado) {
      const encontradosPorUsuario = await base44.asServiceRole.entities.Paciente.filter({ user_id: user.id }, { limit: 2 });
      const pacientesPorUsuario = lista(encontradosPorUsuario);
      if (pacientesPorUsuario.length > 1) {
        return Response.json({ error: 'Há mais de um cadastro de paciente vinculado a esta conta. Contate a clínica.' }, { status: 409 });
      }
      pacienteVinculado = pacientesPorUsuario[0] || null;
    }
    if (!pacienteVinculado && emailPaciente) {
      const encontradosPaciente = await base44.asServiceRole.entities.Paciente.filter({ email: emailPaciente }, { limit: 10 });
      const pacientes = lista(encontradosPaciente);
      pacienteVinculado = pacientes.find((item) => String(item.email || '').trim().toLowerCase() === emailPaciente) || null;
    }

    const profissionalIndicadoId = pacienteVinculado?.profissional_indicacao_id || null;
    const profissionalIndicado = profissionalIndicadoId
      ? await base44.asServiceRole.entities.Profissional.get(profissionalIndicadoId).catch(() => null)
      : null;
    const idsProfissionais = new Set([
      ...(Array.isArray(pacienteVinculado?.profissional_ids) ? pacienteVinculado.profissional_ids : []),
      user.data?.profissional_id,
      user.profissional_id,
      profissional?.id,
    ].filter(Boolean));

    if (!profissional && idsProfissionais.size) {
      const principal = user.data?.profissional_id && idsProfissionais.has(user.data.profissional_id) ? user.data.profissional_id : [...idsProfissionais][0];
      profissional = await base44.asServiceRole.entities.Profissional.get(principal)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    }

    const consultasEncontradas = [];
    if (pacienteVinculado?.id) {
      const porPaciente = await base44.asServiceRole.entities.Consulta.filter(
        { paciente_id: pacienteVinculado.id }, { sort: '-data', limit: 100 }
      );
      consultasEncontradas.push(...lista(porPaciente));
    }

    // Compatibilidade com agendamentos antigos criados diretamente pela conta do paciente.
    const porCriador = await base44.asServiceRole.entities.Consulta.filter(
      { created_by_id: user.id }, { sort: '-data', limit: 100 }
    );
    consultasEncontradas.push(...lista(porCriador));

    const consultasUnicas = [...new Map(consultasEncontradas.map((consulta) => [consulta.id, consulta])).values()]
      .sort((a, b) => String(b.data || '').localeCompare(String(a.data || '')) || String(b.horario || '').localeCompare(String(a.horario || '')))
      .slice(0, 100)
      .map((consulta) => ({
        id: consulta.id,
        profissional_id: consulta.profissional_id,
        profissional_nome: consulta.profissional_nome,
        tipo_consulta: consulta.tipo_consulta,
        data: consulta.data,
        horario: consulta.horario,
        duracao_minutos: consulta.duracao_minutos,
        modalidade: consulta.modalidade,
        status: consulta.status,
        valor: consulta.valor,
        meet_link: consulta.meet_link || null,
      }));

    const idsNutri = new Set();
    for (const id of new Set(consultasUnicas.map(c => c.profissional_id).filter(Boolean))) {
      const p = await base44.asServiceRole.entities.Profissional.get(id).catch(() => null);
      if (p?.especialidade === 'nutricao') idsNutri.add(id);
    }
    const consultasComAnamnese = await Promise.all(consultasUnicas.map(async (c) => {
      const disponivel = c.status === 'PAGA' && idsNutri.has(c.profissional_id);
      if (!disponivel) return { ...c, anamnese_disponivel: false, anamnese_status: null };
      const fichas = lista(await base44.asServiceRole.entities.AnamneseNutricional.filter(
        { consulta_id: c.id }, { limit: 1 }
      ).catch(() => []));
      return {
        ...c,
        anamnese_disponivel: true,
        anamnese_status: fichas[0]?.status || 'pendente',
      };
    }));
    return Response.json({
      profissional: profissional ? publicFields(profissional) : null,
      profissional_indicado: profissionalIndicado ? publicFields(profissionalIndicado) : null,
      consultas: consultasComAnamnese,
      paciente: pacienteVinculado ? {
        nome_completo: pacienteVinculado.nome_completo || '',
        foto_url: pacienteVinculado.foto_url || '',
        telefone: pacienteVinculado.telefone || '',
        email: pacienteVinculado.email || '',
        cpf: pacienteVinculado.cpf || '',
        rg: pacienteVinculado.rg || '',
        endereco: pacienteVinculado.endereco || '',
        data_nascimento: pacienteVinculado.data_nascimento || '',
        objetivo: pacienteVinculado.objetivo || 'emagrecimento',
        alergias: pacienteVinculado.alergias || '',
        medicamentos: pacienteVinculado.medicamentos || '',
        observacoes: pacienteVinculado.observacoes || '',
        historico: pacienteVinculado.historico || '',
        consentimento_lgpd_em: pacienteVinculado.consentimento_lgpd_em || null,
        profissional_indicacao_id: pacienteVinculado.profissional_indicacao_id || null,
      } : null,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}