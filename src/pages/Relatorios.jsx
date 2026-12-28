import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useUserRole } from "@/hooks/useUserRole";
import { Download, RefreshCw } from "lucide-react";

const money = n => Number(n || 0).toLocaleString("pt-BR", {style:"currency",currency:"BRL"});
const norm = v => String(v || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const date = v => v ? String(v).slice(0,10).split("-").reverse().join("/") : "—";
async function all(entity) {
  const result = [];
  for (let offset=0; ; offset+=200) {
    const batch = await base44.entities[entity].list("-created_date", 200, offset);
    if (!Array.isArray(batch)) throw new Error("Resposta inválida: " + entity);
    result.push(...batch);
    if (batch.length < 200) return result;
  }
}
const initial = {Consulta:[],Paciente:[],Profissional:[],Pagamento:[],ComprovanteConsulta:[],MensagemWhatsApp:[]};
const tabs = ["Consultas","Profissionais","Pacientes","Pagamentos","Mensagens","Comprovantes"];
export default function Relatorios() {
  const {isAdmin} = useUserRole();
  const [data,setData] = useState(initial), [loading,setLoading] = useState(false), [error,setError] = useState("");
  const [tab,setTab] = useState("Consultas"), [search,setSearch] = useState(""), [status,setStatus] = useState("");
  const [start,setStart] = useState(""), [end,setEnd] = useState(""), [prof,setProf] = useState(""), [patient,setPatient] = useState("");
  const [selected,setSelected] = useState(null);
  const load = async () => {
    setLoading(true); setError("");
    try {
      const keys=Object.keys(initial);
      const values=await Promise.all(keys.map(all));
      setData(Object.fromEntries(keys.map((k,i)=>[k,values[i]])));
    } catch(e) {setError("Não foi possível carregar todos os dados. Atualize para tentar novamente.");}
    finally {setLoading(false);}
  };
  useEffect(()=>{if(isAdmin) load();},[isAdmin]);
  const names = useMemo(()=>({
    p: Object.fromEntries(data.Paciente.map(x=>[x.id,x.nome_completo])),
    r: Object.fromEntries(data.Profissional.map(x=>[x.id,x.nome_completo]))
  }),[data]);
  const consultas = useMemo(()=>Object.fromEntries(data.Consulta.map(x=>[x.id,x])),[data]);
  const rows = useMemo(()=>{
    if(tab==="Consultas") return data.Consulta.map(x=>({id:x.id, paciente:names.p[x.paciente_id]||x.paciente_nome, profissional:names.r[x.profissional_id]||x.profissional_nome, data:x.data, horario:x.horario, status:x.status, tipo:x.tipo_consulta, modalidade:x.modalidade, duracao:x.duracao_minutos, valor:x.valor, paciente_id:x.paciente_id, profissional_id:x.profissional_id, pagamento:data.Pagamento.filter(p=>p.consulta_id===x.id).map(p=>p.status).join(", "), comprovantes:data.ComprovanteConsulta.filter(p=>p.consulta_id===x.id).length, mensagens:data.MensagemWhatsApp.filter(p=>p.consulta_id===x.id).length}));
    if(tab==="Profissionais") return data.Profissional.map(x=>{const c=data.Consulta.filter(c=>c.profissional_id===x.id); return {id:x.id,profissional:x.nome_completo,especialidade:x.especialidade,email:x.email,whatsapp:x.whatsapp,ativo:x.ativo,valor:x.valor_consulta,consultas:c.length,concluidas:c.filter(c=>c.status==="CONCLUIDA").length, pagas:c.filter(c=>c.status==="PAGA").length, pacientes:new Set(c.map(c=>c.paciente_id).filter(Boolean)).size,profissional_id:x.id};});
    if(tab==="Pacientes") return data.Paciente.map(x=>{const c=data.Consulta.filter(c=>c.paciente_id===x.id); return {id:x.id,paciente:x.nome_completo,email:x.email,telefone:x.telefone,consultas:c.length,concluidas:c.filter(c=>c.status==="CONCLUIDA").length,profissionais:(x.profissional_ids||[]).map(id=>names.r[id]||id).join(", "),paciente_id:x.id, profissional_ids:x.profissional_ids||[]};});
    if(tab==="Pagamentos") return data.Pagamento.map(x=>{const c=consultas[x.consulta_id]||{};return {id:x.id,consulta_id:x.consulta_id,paciente:names.p[c.paciente_id]||x.paciente_nome,profissional:names.r[x.profissional_id]||x.profissional_nome,data:c.data,status:x.status,metodo:x.metodo,valor:x.valor,payment_id:x.payment_id,paciente_id:c.paciente_id,profissional_id:x.profissional_id};});
    if(tab==="Comprovantes") return data.ComprovanteConsulta.map(x=>({id:x.id,consulta_id:x.consulta_id,paciente:x.paciente_nome,profissional:x.profissional_nome,data:x.data,horario:x.horario,codigo:x.codigo_unico,profissional_id:x.profissional_id,paciente_id:consultas[x.consulta_id]?.paciente_id}));
    return data.MensagemWhatsApp.map(x=>{const c=consultas[x.consulta_id]||{};return {id:x.id,consulta_id:x.consulta_id,paciente:x.paciente_nome||c.paciente_nome,profissional:names.r[c.profissional_id]||c.profissional_nome,data:c.data,tipo:x.tipo,status:x.status,enviado_em:x.enviado_em,erro:x.erro,paciente_id:c.paciente_id,profissional_id:c.profissional_id};});
  },[tab,data,names,consultas]);
  const filtered=rows.filter(x=>(!search||norm(Object.values(x).join(" ")).includes(norm(search)))&&(!status||x.status===status)&&(!prof||x.profissional_id===prof||(Array.isArray(x.profissional_ids)&&x.profissional_ids.includes(prof)))&&(!patient||x.paciente_id===patient)&&(!start||(x.data&&x.data>=start))&&(!end||(x.data&&x.data<=end)));
  const statuses=[...new Set(rows.map(x=>x.status).filter(Boolean))];
  const changeTab=t=>{setTab(t);setSearch("");setStatus("");setStart("");setEnd("");setProf("");setPatient("");setSelected(null);};
  const exportCsv=()=>{
    if(!filtered.length)return;
    const keys=Object.keys(filtered[0]).filter(k=>!["paciente_id","profissional_id","profissional_ids"].includes(k));
    const cell=v=>{let s=String(v??""); if(/^[=+@\-\t\r]/.test(s))s="'"+s; return '"'+s.replace(/"/g,'""')+'"';};
    const csv="\uFEFF"+[keys.map(cell).join(";"),...filtered.map(x=>keys.map(k=>cell(x[k])).join(";"))].join("\r\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})); const a=document.createElement("a");a.href=url;a.download="CDN-relatorio-"+tab+".csv";a.click();URL.revokeObjectURL(url);
  };
  if(!isAdmin)return null;
  const showDate=!["Pacientes","Profissionais"].includes(tab);
  const keys=filtered.length?Object.keys(filtered[0]).filter(k=>!["paciente_id","profissional_id","profissional_ids","id","consulta_id"].includes(k)):[];
  const label=k=>({duracao:"Duração (min)",payment_id:"ID pagamento",enviado_em:"Enviado em",codigo:"Código",valor:"Valor (R$)",concluidas:"Concluídas",pagas:"Pagas",pacientes:"Pacientes",profissionais:"Profissionais",consultas:"Consultas"}[k]||k.replaceAll("_"," "));
  const fmt=(k,v)=>v==null||v===""?"—":k==="data"?date(v):k==="valor"?money(v):typeof v==="boolean"?(v?"Sim":"Não"):String(v);
  const cls="border rounded-lg px-3 py-2 text-sm bg-white min-w-0";
  return <main className="max-w-7xl mx-auto p-4 md:p-8 space-y-5">
    <header><h1 className="text-2xl font-bold text-slate-800">Relatórios administrativos</h1><p className="text-sm text-slate-500">Gestão de atividades da clínica. Acesso exclusivo do administrador.</p></header>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{[["Profissionais",data.Profissional.length],["Pacientes",data.Paciente.length],["Consultas",data.Consulta.length],["Pagamentos aprovados",money(data.Pagamento.filter(x=>x.status==="aprovado").reduce((s,x)=>s+Number(x.valor||0),0))]].map(([l,v])=><div key={l} className="bg-white border rounded-xl p-4"><p className="text-xs text-slate-500">{l}</p><p className="text-xl font-bold text-emerald-700">{v}</p></div>)}</div>
    <div className="flex flex-wrap gap-2">{tabs.map(t=><button key={t} onClick={()=>changeTab(t)} className={cls+(tab===t?" bg-emerald-600 text-white":"")}>{t}</button>)}</div>
    <section className="bg-white border rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap gap-2">
        <input className={cls} placeholder="Buscar nos registros" value={search} onChange={e=>setSearch(e.target.value)}/>
        {tab!=="Profissionais"&&<select className={cls} value={prof} onChange={e=>setProf(e.target.value)}><option value="">Todos os profissionais</option>{data.Profissional.map(x=><option key={x.id} value={x.id}>{x.nome_completo}</option>)}</select>}
        {tab!=="Pacientes"&&tab!=="Profissionais"&&<select className={cls} value={patient} onChange={e=>setPatient(e.target.value)}><option value="">Todos os pacientes</option>{data.Paciente.map(x=><option key={x.id} value={x.id}>{x.nome_completo}</option>)}</select>}
        {statuses.length>0&&<select className={cls} value={status} onChange={e=>setStatus(e.target.value)}><option value="">Todos os status</option>{statuses.map(s=><option key={s}>{s}</option>)}</select>}
        {showDate&&<><label className="text-xs">De <input type="date" className={cls} value={start} onChange={e=>setStart(e.target.value)}/></label><label className="text-xs">Até <input type="date" className={cls} value={end} onChange={e=>setEnd(e.target.value)}/></label></>}
      </div>
      <div className="flex flex-wrap gap-2 items-center"><button className={cls} onClick={()=>{setSearch("");setStatus("");setStart("");setEnd("");setProf("");setPatient("");}}>Limpar filtros</button><button className={cls} disabled={loading} onClick={load}><RefreshCw className="inline w-4 h-4"/> Atualizar</button><button className={cls} disabled={loading||!!error||!filtered.length} onClick={exportCsv}><Download className="inline w-4 h-4"/> Exportar CSV</button><span className="text-sm text-slate-500">{filtered.length} registro(s)</span></div>
      {loading?<p>Carregando relatórios...</p>:error?<p role="alert" className="text-red-700">{error}</p>:<div className="overflow-auto"><table className="text-sm w-full text-left"><thead><tr>{keys.map(k=><th key={k} className="p-2 capitalize whitespace-nowrap">{label(k)}</th>)}<th>Detalhes</th></tr></thead><tbody>{filtered.map(x=><tr key={x.id} className="border-t">{keys.map(k=><td key={k} className="p-2">{fmt(k,x[k])}</td>)}<td><button className="text-emerald-700 underline" onClick={()=>setSelected(x)}>Ver</button></td></tr>)}</tbody></table>{!filtered.length&&<p>Nenhum registro encontrado.</p>}</div>}
      {selected&&<div className="border rounded-lg p-4"><button className="float-right" onClick={()=>setSelected(null)}>Fechar</button><h2 className="font-bold">Detalhes do registro</h2>{Object.entries(selected).map(([k,v])=><p key={k} className="text-sm break-all"><strong className="capitalize">{label(k)}:</strong> {fmt(k,v)}</p>)}{(tab==="Profissionais"||tab==="Pacientes")&&<div className="mt-3"><h3 className="font-semibold">Histórico de consultas</h3>{data.Consulta.filter(c=>tab==="Profissionais"?c.profissional_id===selected.id:c.paciente_id===selected.id).map(c=><p key={c.id} className="text-sm">{date(c.data)} {c.horario} — {c.paciente_nome} / {c.profissional_nome} — {c.status}</p>)}</div>}</div>}
    </section><p className="text-xs text-slate-500">Relatório operacional dos registros existentes. Não inclui prontuários, documentos clínicos, chaves Pix ou conteúdo de mensagens. Datas de consultas são usadas nos filtros de período.</p>
  </main>;
}
