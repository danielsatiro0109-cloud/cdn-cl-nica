import { enviarMensagemWhatsApp } from './whatsapp.ts';
export const items = (r:any) => Array.isArray(r) ? r : (r?.items || []);
export async function elegivel(b:any,c:any) {
  if (!c?.profissional_id || !c?.paciente_id) return false;
  const atual = await b.asServiceRole.entities.Consulta.get(c.id).catch(()=>null);
  if (atual?.status !== 'PAGA') return false;
  const p = await b.asServiceRole.entities.Profissional.get(c.profissional_id).catch(()=>null);
  return p?.especialidade === 'nutricao';
}
export async function obterAnamnese(b:any,c:any) {
  if (!await elegivel(b,c)) return null;
  const E=b.asServiceRole.entities.AnamneseNutricional;
  const existing=items(await E.filter({consulta_id:c.id},{limit:1}))[0];
  if(existing) return existing;
  return await E.create({consulta_id:c.id,paciente_id:c.paciente_id,profissional_id:c.profissional_id,status:'pendente',respostas:{}});
}
