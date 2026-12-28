import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

/**
 * Receituário de fórmulas manipuladas e fitoterápicos.
 * Exclusivo para nutricionista: valida o perfil antes de qualquer gravação.
 * Ações: "criar" (nova receita) e "assinar" (registra o PDF assinado no GOV.BR).
 */
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const profissionalId = user?.data?.profissional_id || user?.profissional_id || '';
    const profissional = profissionalId
      ? await base44.asServiceRole.entities.Profissional.get(profissionalId).catch(() => null)
      : null;

    if (!profissional || String(profissional.especialidade || '') !== 'nutricao') {
      return Response.json(
        { error: 'Somente nutricionista pode prescrever fórmulas manipuladas e fitoterápicos.' },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const acao = String(body.acao || 'criar');

    if (acao === 'assinar') {
      const receitaId = String(body.receita_id || '').trim();
      const arquivo = String(body.arquivo_assinado || '').trim();
      if (!receitaId || !arquivo) {
        return Response.json({ error: 'Informe a receita e o PDF assinado.' }, { status: 400 });
      }

      const receita = await base44.asServiceRole.entities.Receita
        .get(receitaId)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!receita) return Response.json({ error: 'Receita não encontrada.' }, { status: 404 });
      if (receita.profissional_id !== profissional.id) {
        return Response.json({ error: 'Esta receita pertence a outro profissional.' }, { status: 403 });
      }

      const atualizada = await base44.asServiceRole.entities.Receita.update(receitaId, {
        arquivo_assinado: arquivo,
        status: 'assinada',
        assinado_em: new Date().toISOString(),
      });
      return Response.json({ receita: atualizada });
    }

    const pacienteId = String(body.paciente_id || '').trim();
    const paciente = pacienteId
      ? await base44.asServiceRole.entities.Paciente.get(pacienteId).catch(() => null)
      : null;
    if (!paciente) return Response.json({ error: 'Selecione o paciente.' }, { status: 400 });

    const tipo = body.tipo === 'fitoterapico' ? 'fitoterapico' : 'formula_manipulada';
    const itens = (Array.isArray(body.itens) ? body.itens : [])
      .map((item: any) => ({
        nome: String(item?.nome || '').trim(),
        concentracao: String(item?.concentracao || '').trim(),
        forma: String(item?.forma || '').trim(),
        quantidade: String(item?.quantidade || '').trim(),
        posologia: String(item?.posologia || '').trim(),
      }))
      .filter((item: any) => item.nome);
    if (!itens.length) {
      return Response.json({ error: 'Adicione pelo menos um item à prescrição.' }, { status: 400 });
    }

    const registro = String(body.profissional_registro || '').trim();
    if (!registro) {
      return Response.json({ error: 'Informe o seu registro no CRN para emitir a receita.' }, { status: 400 });
    }

    const data = String(body.data || '').trim() || new Date().toISOString().split('T')[0];
    const codigo = `REC-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

    const criada = await base44.asServiceRole.entities.Receita.create({
      codigo,
      paciente_id: paciente.id,
      paciente_nome: paciente.nome_completo,
      profissional_id: profissional.id,
      profissional_nome: profissional.nome_completo,
      profissional_registro: registro,
      consulta_id: String(body.consulta_id || '').trim() || null,
      tipo,
      data,
      itens,
      orientacoes: String(body.orientacoes || '').trim(),
      status: 'aguardando_assinatura',
    });

    return Response.json({ receita: criada });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}