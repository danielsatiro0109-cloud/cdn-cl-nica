import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const lista = (r: any): any[] => Array.isArray(r) ? r : (r?.items || []);
const agora = () => new Date().toISOString();
const evento = (acao: string, user: any, detalhe = '') => ({
  acao, usuario_id: user.id, usuario_email: user.email || '', detalhe, em: agora(),
});

export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: any) => e.status === 401 ? null : Promise.reject(e));
    if (!user) return Response.json({ error: 'Não autenticado.' }, { status: 401 });
    const body = await req.json().catch(() => ({}));
    const acao = String(body.acao || '');

    const ehAdmin = user.role === 'admin';
    const profissionalId = user.data?.profissional_id || user.profissional_id || null;
    const profissional = profissionalId
      ? await base44.asServiceRole.entities.Profissional.get(profissionalId).catch(() => null)
      : null;

    if (acao === 'contexto') {
      return Response.json({
        profissional: profissional ? {
          id: profissional.id, nome_completo: profissional.nome_completo,
          especialidade: profissional.especialidade, crn: profissional.crn || '',
          crn_ativo: Boolean(profissional.crn_ativo),
          fitoterapia_status: profissional.fitoterapia_status || 'PENDENTE',
        } : null,
        role: user.role,
      });
    }

    if (acao === 'validar_habilitacao') {
      if (!ehAdmin) return Response.json({ error: 'Somente administrador pode validar documentos profissionais.' }, { status: 403 });
      const id = String(body.profissional_id || '');
      const status = body.resultado === 'APROVADA' ? 'APROVADA' : 'REJEITADA';
      const evidencia = String(body.evidencia || '').trim();
      if (!id || !evidencia) return Response.json({ error: 'Informe profissional e evidência documental conferida.' }, { status: 400 });
      const alvo = await base44.asServiceRole.entities.Profissional.get(id).catch(() => null);
      if (!alvo || alvo.especialidade !== 'nutricao') return Response.json({ error: 'Nutricionista não encontrada.' }, { status: 404 });
      const atualizado = await base44.asServiceRole.entities.Profissional.update(id, {
        crn_ativo: status === 'APROVADA', crn_validado_em: status === 'APROVADA' ? agora() : null,
        fitoterapia_status: status, fitoterapia_validada_em: agora(),
        fitoterapia_observacao_validacao: evidencia,
      });
      return Response.json({ profissional: atualizado });
    }

    if (acao === 'criar') {
      if (user.role !== 'profissional' || !profissional) return Response.json({ error: 'Apenas profissional vinculado pode emitir receitas.' }, { status: 403 });
      if (profissional.especialidade !== 'nutricao') return Response.json({ error: 'Nesta primeira etapa, o receituário está habilitado somente para Nutrição.' }, { status: 403 });
      if (!profissional.crn || !profissional.crn_ativo) return Response.json({ error: 'CRN ativo ainda não foi validado pela clínica.' }, { status: 403 });
      if (body.tipo === 'fitoterapico' && profissional.fitoterapia_status !== 'APROVADA') {
        return Response.json({ error: 'A habilitação em Fitoterapia precisa ser conferida e aprovada pelo administrador antes da emissão.' }, { status: 403 });
      }
      const p = body.prescricao || {};
      const obrigatorios = ['nomenclatura_botanica', 'parte_utilizada', 'forma_extracao', 'forma_farmaceutica', 'via_administracao', 'posologia'];
      const faltantes = obrigatorios.filter((k) => !String(p[k] || '').trim());
      if (!body.paciente_id || !body.paciente_nome || faltantes.length) {
        return Response.json({ error: 'Informe o paciente e todos os campos obrigatórios da prescrição.', faltantes }, { status: 400 });
      }
      const paciente = await base44.asServiceRole.entities.Paciente.get(body.paciente_id).catch(() => null);
      if (!paciente) return Response.json({ error: 'Paciente não encontrado.' }, { status: 404 });
      const vinculos = paciente.profissional_ids || [];
      if (!ehAdmin && !vinculos.includes(profissional.id)) return Response.json({ error: 'Paciente não vinculado a este profissional.' }, { status: 403 });
      const registro = await base44.asServiceRole.entities.Receituario.create({
        paciente_id: paciente.id, paciente_nome: paciente.nome_completo,
        paciente_email: paciente.email || '', profissional_id: profissional.id,
        profissional_nome: profissional.nome_completo, crn: profissional.crn,
        tipo: body.tipo, prescricao_json: JSON.stringify(p),
        status: 'AGUARDANDO_ASSINATURA', validacao_assinatura: 'NAO_VALIDADA',
        compartilhar_farmacia: body.farmacia?.enviar === true, autorizacao_farmacia: body.farmacia?.autorizado === true,
        farmacia_nome: String(body.farmacia?.nome || ''), farmacia_email: String(body.farmacia?.email || ''),
        eventos: [evento('CRIACAO', user, 'Receita gerada para assinatura externa.'), ...(body.farmacia?.enviar === true && body.farmacia?.autorizado === true ? [evento('AUTORIZACAO_FARMACIA', user, 'Profissional registrou confirmação de autorização do paciente para compartilhamento.') ] : [])],
      });
      return Response.json({ receituario: registro });
    }

    if (acao === 'anexar_rascunho') {
      const r = await base44.asServiceRole.entities.Receituario.get(String(body.receituario_id || '')).catch(() => null);
      if (!r) return Response.json({ error: 'Receituário não encontrado.' }, { status: 404 });
      if (!ehAdmin && (!profissional || r.profissional_id !== profissional.id)) return Response.json({ error: 'Sem permissão.' }, { status: 403 });
      if (!body.file_uri) return Response.json({ error: 'PDF original não informado.' }, { status: 400 });
      const updated = await base44.asServiceRole.entities.Receituario.update(r.id, { pdf_rascunho_uri: String(body.file_uri), eventos: [...(r.eventos || []), evento('PDF_RASCUNHO', user)] });
      return Response.json({ receituario: updated });
    }

    if (acao === 'anexar_assinatura') {
      const r = await base44.asServiceRole.entities.Receituario.get(String(body.receituario_id || '')).catch(() => null);
      if (!r) return Response.json({ error: 'Receituário não encontrado.' }, { status: 404 });
      if (!ehAdmin && (!profissional || r.profissional_id !== profissional.id)) return Response.json({ error: 'Sem permissão.' }, { status: 403 });
      if (!body.file_uri) return Response.json({ error: 'Arquivo assinado não informado.' }, { status: 400 });
      const updated = await base44.asServiceRole.entities.Receituario.update(r.id, {
        pdf_assinado_uri: String(body.file_uri), status: 'AGUARDANDO_VALIDACAO',
        validacao_assinatura: 'NAO_VALIDADA',
        eventos: [...(r.eventos || []), evento('UPLOAD_ASSINADO', user, 'PDF assinado recebido; aguardando conferência no validador oficial do ITI.')],
      });
      return Response.json({ receituario: updated, aviso: 'A assinatura ainda não foi validada. Não envie ao paciente/farmácia antes da conferência.' });
    }

    if (acao === 'validar_assinatura') {
      if (!ehAdmin) return Response.json({ error: 'Somente administrador pode registrar a conferência.' }, { status: 403 });
      const r = await base44.asServiceRole.entities.Receituario.get(String(body.receituario_id || '')).catch(() => null);
      if (!r) return Response.json({ error: 'Receituário não encontrado.' }, { status: 404 });
      const aprovada = body.resultado === 'APROVADA';
      if (!String(body.observacao || '').trim()) return Response.json({ error: 'Registre a evidência da conferência no ITI.' }, { status: 400 });
      const updated = await base44.asServiceRole.entities.Receituario.update(r.id, {
        status: aprovada ? 'VALIDADA' : 'CANCELADA',
        validacao_assinatura: aprovada ? 'VALIDADA_MANUALMENTE' : 'REJEITADA',
        validacao_por: user.email || user.id, validacao_em: agora(),
        observacao_validacao: String(body.observacao),
        eventos: [...(r.eventos || []), evento('VALIDACAO_ASSINATURA', user, String(body.observacao))],
      });
      return Response.json({ receituario: updated });
    }

    if (acao === 'obter_link_paciente') {
      if (user.role !== 'paciente') return Response.json({ error: 'Acesso exclusivo ao paciente.' }, { status: 403 });
      const r = await base44.asServiceRole.entities.Receituario.get(String(body.receituario_id || '')).catch(() => null);
      if (!r || String(r.paciente_email || '').toLowerCase() !== String(user.email || '').toLowerCase()) return Response.json({ error: 'Receituário não encontrado.' }, { status: 404 });
      if (!['VALIDADA', 'ENVIADA'].includes(r.status) || !r.pdf_assinado_uri) return Response.json({ error: 'Documento ainda não está disponível.' }, { status: 409 });
      const link = await base44.asServiceRole.integrations.Core.CreateFileSignedUrl({ file_uri: r.pdf_assinado_uri, expires_in: 300 });
      return Response.json({ signed_url: link.signed_url });
    }

    if (acao === 'listar') {
      let filtros: any = {};
      if (ehAdmin) filtros = {};
      else if (user.role === 'profissional' && profissional) filtros = { profissional_id: profissional.id };
      else if (user.role === 'paciente') {
        const pacientes = lista(await base44.asServiceRole.entities.Paciente.filter({ email: String(user.email || '').toLowerCase() }, { limit: 10 }));
        const ids = pacientes.map((p: any) => p.id);
        const todos = lista(await base44.asServiceRole.entities.Receituario.list());
        return Response.json({ receituarios: todos.filter((r: any) => ids.includes(r.paciente_id)).map((r: any) => ({ id: r.id, profissional_nome: r.profissional_nome, tipo: r.tipo, status: r.status, enviado_em: r.enviado_em, created_date: r.created_date })) });
      } else return Response.json({ error: 'Sem permissão.' }, { status: 403 });
      const todos = lista(await base44.asServiceRole.entities.Receituario.filter(filtros, { sort: '-created_date', limit: 100 }));
      return Response.json({ receituarios: todos });
    }

    if (acao === 'enviar') {
      const r = await base44.asServiceRole.entities.Receituario.get(String(body.receituario_id || '')).catch(() => null);
      if (!r) return Response.json({ error: 'Receituário não encontrado.' }, { status: 404 });
      if (!ehAdmin && (!profissional || r.profissional_id !== profissional.id)) return Response.json({ error: 'Sem permissão.' }, { status: 403 });
      if (r.status !== 'VALIDADA' || r.validacao_assinatura !== 'VALIDADA_MANUALMENTE' || !r.pdf_assinado_uri) {
        return Response.json({ error: 'A receita precisa ter assinatura conferida antes do envio.' }, { status: 409 });
      }
      if (!r.paciente_email) return Response.json({ error: 'Paciente sem e-mail cadastrado.' }, { status: 400 });
      if (body.enviar_farmacia === true && (!r.autorizacao_farmacia || !r.compartilhar_farmacia || !r.farmacia_email)) {
        return Response.json({ error: 'Compartilhamento com farmácia não autorizado ou sem destinatário registrado.' }, { status: 400 });
      }
      const anexo = [{ filename: 'receituario-cdn-assinado.pdf', file_url: r.pdf_assinado_uri }];
      await base44.asServiceRole.integrations.Core.SendEmail({
        to: r.paciente_email, subject: 'Seu receituário eletrônico - CDN Clínica Virtual',
        text: 'Seu receituário eletrônico assinado está anexado. O documento também ficará disponível no portal do paciente.',
        attachments: anexo,
      });
      let farmaciaEnviada = false;
      if (body.enviar_farmacia === true) {
        await base44.asServiceRole.integrations.Core.SendEmail({
          to: r.farmacia_email, subject: 'Receituário para manipulação - CDN Clínica Virtual',
          text: 'Encaminhamos o receituário autorizado pelo paciente para atendimento. Utilize somente os dados necessários à manipulação.',
          attachments: anexo,
        });
        farmaciaEnviada = true;
      }
      const updated = await base44.asServiceRole.entities.Receituario.update(r.id, {
        status: 'ENVIADA', enviado_em: agora(),
        eventos: [...(r.eventos || []), evento('ENVIO_EMAIL', user, farmaciaEnviada ? 'Paciente e farmácia' : 'Somente paciente')],
      });
      return Response.json({ ok: true, farmacia_enviada: farmaciaEnviada, receituario: updated });
    }

    if (acao === 'cancelar') {
      const r = await base44.asServiceRole.entities.Receituario.get(String(body.receituario_id || '')).catch(() => null);
      if (!r) return Response.json({ error: 'Receituário não encontrado.' }, { status: 404 });
      if (!ehAdmin && (!profissional || r.profissional_id !== profissional.id)) return Response.json({ error: 'Sem permissão.' }, { status: 403 });
      const updated = await base44.asServiceRole.entities.Receituario.update(r.id, {
        status: 'CANCELADA', eventos: [...(r.eventos || []), evento('CANCELAMENTO', user)],
      });
      return Response.json({ receituario: updated });
    }

    return Response.json({ error: 'Ação inválida.' }, { status: 400 });
  } catch (error: any) {
    return Response.json({ error: error?.message || 'Erro interno.' }, { status: 500 });
  }
}