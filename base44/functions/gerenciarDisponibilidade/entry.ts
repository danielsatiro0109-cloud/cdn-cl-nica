import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
const lista = r => Array.isArray(r) ? r : r?.items || [];
export default async function(req) {
  try {
    const api = createClientFromRequest(req);
    const user = await api.auth.me().catch(() => null);
    if (!user) return Response.json({error:'Faça login.'},{status:401});
    if (!['admin','profissional'].includes(user.role)) return Response.json({error:'Acesso não autorizado.'},{status:403});
    const body = await req.json();
    const db = api.asServiceRole.entities;
    let prof;
    if (user.role === 'profissional') {
      const email = String(user.email || '').trim().toLowerCase();
      if (!email) return Response.json({error:'E-mail do profissional não identificado.'},{status:403});
      const matches = lista(await db.Profissional.filter({email}));
      if (matches.length !== 1) return Response.json({error:'Vínculo do profissional não identificado. Solicite revisão ao administrador.'},{status:403});
      prof = matches[0];
    } else {
      prof = await db.Profissional.get(String(body.profissional_id || '')).catch(() => null);
    }
    if (!prof) return Response.json({error:'Profissional não encontrado.'},{status:404});
    const action = body.acao;
    let atual = null;
    if (action === 'editar' || action === 'excluir') {
      atual = await db.Disponibilidade.get(String(body.id || '')).catch(() => null);
      if (!atual || atual.profissional_id !== prof.id) return Response.json({error:'Horário não pertence ao profissional.'},{status:403});
    }
    if (action === 'excluir') {
      await db.Disponibilidade.delete(atual.id);
      return Response.json({ok:true});
    }
    if (!['criar','editar'].includes(action)) return Response.json({error:'Ação inválida.'},{status:400});
    const dias = ['segunda','terca','quarta','quinta','sexta','sabado','domingo'];
    const inicio = String(body.horario_inicio || ''), fim = String(body.horario_fim || '');
    const hora = /^([01]\\d|2[0-3]):[0-5]\\d$/;
    if (!dias.includes(body.dia_semana) || !hora.test(inicio) || !hora.test(fim) || inicio >= fim)
      return Response.json({error:'Dia ou intervalo inválido.'},{status:400});
    const existentes = lista(await db.Disponibilidade.filter({profissional_id:prof.id, dia_semana:body.dia_semana}));
    if (existentes.some(x => x.id !== atual?.id && inicio < String(x.horario_fim).slice(0,5) && String(x.horario_inicio).slice(0,5) < fim))
      return Response.json({error:'Este intervalo se sobrepõe a outro horário.'},{status:409});
    const dados = {profissional_id:prof.id, profissional_nome:prof.nome_completo, dia_semana:body.dia_semana, horario_inicio:inicio, horario_fim:fim};
    const registro = atual ? await db.Disponibilidade.update(atual.id,dados) : await db.Disponibilidade.create(dados);
    return Response.json({ok:true,registro});
  } catch(e) { return Response.json({error:'Não foi possível salvar a disponibilidade.'},{status:500}); }
}
