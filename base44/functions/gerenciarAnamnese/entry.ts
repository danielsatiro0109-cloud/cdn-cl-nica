import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { items, obterAnamnese } from '../../shared/anamnese.ts';
export default async function(req:Request) {
 try {
  const b=createClientFromRequest(req);
  const u=await b.auth.me().catch(()=>null);
  if(!u) return Response.json({error:'Entre na sua conta.'},{status:401});
  const body=await req.json().catch(()=>({}));
  const c=await b.asServiceRole.entities.Consulta.get(String(body.consulta_id||'')).catch(()=>null);
  if(!c) return Response.json({error:'Consulta não encontrada.'},{status:404});
  const p=await b.asServiceRole.entities.Paciente.get(c.paciente_id).catch(()=>null);
  const prof=await b.asServiceRole.entities.Profissional.get(c.profissional_id).catch(()=>null);
  const paciente=!!p?.user_id && p.user_id===u.id && u.role==='paciente';
  const profissional=u.role==='profissional' && !!prof?.email && String(prof.email).trim().toLowerCase()===String(u.email||'').trim().toLowerCase();
  if(!paciente && !profissional) return Response.json({error:'Acesso negado.'},{status:403});
  if(prof?.especialidade!=='nutricao' || !['PAGA','CONCLUIDA'].includes(c.status)) return Response.json({error:'Ficha indisponível.'},{status:403});
  let ficha=items(await b.asServiceRole.entities.AnamneseNutricional.filter({consulta_id:c.id},{limit:1}))[0];
  if(!ficha && c.status==='PAGA') ficha=await obterAnamnese(b,c);
  if(!ficha) return Response.json({error:'Ficha não encontrada.'},{status:404});
  if(body.acao==='ler') return Response.json({ficha, paciente: {nome_completo:p?.nome_completo,data_nascimento:p?.data_nascimento,telefone:p?.telefone,email:p?.email}, perfil:paciente?'paciente':'profissional'});
  const E=b.asServiceRole.entities.AnamneseNutricional;
  if(paciente && ['salvar','enviar'].includes(body.acao)) {
   if(c.status!=='PAGA'|| !['pendente','em_preenchimento'].includes(ficha.status)) return Response.json({error:'Ficha já enviada ou encerrada.'},{status:409});
   if(!body.respostas || typeof body.respostas!=='object' || Array.isArray(body.respostas)) return Response.json({error:'Respostas inválidas.'},{status:400});
   const respostas=Object.fromEntries(Object.entries(body.respostas).filter(([k,v])=>/^q[0-9]+$/.test(k)&&typeof v==='string').map(([k,v])=>[k,(v as string).slice(0,5000)]));
   if(JSON.stringify(respostas).length>100000) return Response.json({error:'Ficha muito extensa.'},{status:400});
   if(body.acao==='enviar' && body.consentimento!==true) return Response.json({error:'Confirme o consentimento.'},{status:400});
   ficha=await E.update(ficha.id,{respostas,status:body.acao==='enviar'?'aguardando_avaliacao':'em_preenchimento',...(body.acao==='enviar'?{enviado_em:new Date().toISOString(),consentimento_em:new Date().toISOString(),versao_termo:'1'}:{})});
  } else if(profissional && body.acao==='concluir') {
   if(ficha.status!=='aguardando_avaliacao') return Response.json({error:'Ficha não está aguardando avaliação.'},{status:409});
   ficha=await E.update(ficha.id,{status:'concluida',observacoes:String(body.observacoes||'').slice(0,10000),assinatura:prof.nome_completo,concluido_em:new Date().toISOString()});
  } else return Response.json({error:'Ação não permitida.'},{status:403});
  return Response.json({ficha});
 } catch(e) {return Response.json({error:'Não foi possível processar a ficha.'},{status:500});}
}