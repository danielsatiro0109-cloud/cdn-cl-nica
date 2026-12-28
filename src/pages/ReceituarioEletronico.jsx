import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { jsPDF } from "jspdf";
import { FileText, Upload, Send, AlertTriangle, Loader2, RefreshCw } from "lucide-react";

const vazio = { nomenclatura_botanica: "", nome_popular: "", parte_utilizada: "", forma_extracao: "", padronizacao: "", forma_farmaceutica: "", via_administracao: "", posologia: "", quantidade: "", observacoes: "" };
const labelStatus = { AGUARDANDO_ASSINATURA: "Aguardando assinatura", AGUARDANDO_VALIDACAO: "Aguardando validação", VALIDADA: "Assinatura conferida", ENVIADA: "Enviada", CANCELADA: "Cancelada", RASCUNHO: "Rascunho" };

export default function ReceituarioEletronico() {
  const [contexto, setContexto] = useState(null);
  const [pacientes, setPacientes] = useState([]);
  const [receituarios, setReceituarios] = useState([]);
  const [profissionais, setProfissionais] = useState([]);
  const [pacienteId, setPacienteId] = useState("");
  const [tipo, setTipo] = useState("fitoterapico");
  const [prescricao, setPrescricao] = useState(vazio);
  const [farmacia, setFarmacia] = useState({ enviar: false, autorizado: false, nome: "", email: "" });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [mensagem, setMensagem] = useState("");

  const carregar = async () => {
    setLoading(true);
    try {
      const [ctx, lista, ps] = await Promise.all([
        base44.functions.invoke("gerenciarReceituario", { acao: "contexto" }),
        base44.functions.invoke("gerenciarReceituario", { acao: "listar" }),
        base44.entities.Paciente.list(),
      ]);
      setContexto(ctx?.data || {});
      setReceituarios(lista?.data?.receituarios || []);
      setPacientes(Array.isArray(ps) ? ps : (ps?.items || []));
      if (ctx?.data?.role === "admin") { const listaProf = await base44.entities.Profissional.list(); setProfissionais(Array.isArray(listaProf) ? listaProf : (listaProf?.items || [])); }
    } catch (e) {
      setMensagem(e?.response?.data?.error || "Não foi possível carregar o receituário.");
    } finally { setLoading(false); }
  };

  useEffect(() => { carregar(); }, []);

  const paciente = useMemo(() => pacientes.find((p) => p.id === pacienteId), [pacientes, pacienteId]);
  const prof = contexto?.profissional;
  const habilitado = contexto?.role === "profissional" && prof?.especialidade === "nutricao" && prof?.crn_ativo && (tipo !== "fitoterapico" || prof?.fitoterapia_status === "APROVADA");

  const alterar = (campo, valor) => setPrescricao((p) => ({ ...p, [campo]: valor }));

  const gerar = async (e) => {
    e.preventDefault();
    if (!paciente) return setMensagem("Selecione um paciente.");
    if (!habilitado) return setMensagem("Seu CRN e sua habilitação precisam estar validados pela administração.");
    setBusy(true); setMensagem("");
    try {
      const criado = await base44.functions.invoke("gerenciarReceituario", { acao: "criar", paciente_id: paciente.id, paciente_nome: paciente.nome_completo, tipo, prescricao, farmacia });
      const r = criado?.data?.receituario;
      if (!r?.id) throw new Error(criado?.data?.error || "Não foi possível registrar o receituário.");
      const pdf = new jsPDF();
      pdf.setFontSize(16); pdf.text("CDN CLÍNICA VIRTUAL - RECEITUÁRIO", 15, 18);
      pdf.setFontSize(10); pdf.text(`Paciente: ${paciente.nome_completo}`, 15, 30);
      pdf.text(`Nutricionista: ${prof.nome_completo} | CRN: ${prof.crn}`, 15, 37);
      pdf.text(`Contato institucional: ${prof.email || ""} | ${prof.whatsapp || ""}`, 15, 44);
      pdf.text(`Data: ${new Date().toLocaleDateString("pt-BR")}`, 15, 51);
      let y = 65;
      const campos = [
        ["Nomenclatura botânica", prescricao.nomenclatura_botanica], ["Nome popular", prescricao.nome_popular],
        ["Parte utilizada", prescricao.parte_utilizada], ["Forma/meio de extração", prescricao.forma_extracao],
        ["Padronização", prescricao.padronizacao], ["Forma farmacêutica", prescricao.forma_farmaceutica],
        ["Via de administração", prescricao.via_administracao], ["Posologia", prescricao.posologia],
        ["Quantidade", prescricao.quantidade], ["Observações", prescricao.observacoes],
      ];
      campos.forEach(([k,v]) => { if (v) { const lines = pdf.splitTextToSize(`${k}: ${v}`, 175); if (y > 265) { pdf.addPage(); y = 20; } pdf.text(lines, 15, y); y += lines.length * 6 + 2; } });
      pdf.text("Carimbo e assinatura da nutricionista: inserir por meio da assinatura digital.", 15, Math.min(y + 8, 270));
      const blob = pdf.output("blob");
      const file = new File([blob], `receituario-${r.id}.pdf`, { type: "application/pdf" });
      const upload = await base44.integrations.Core.UploadPrivateFile({ file });
      await base44.functions.invoke("gerenciarReceituario", { acao: "anexar_rascunho", receituario_id: r.id, file_uri: upload.file_uri });
      pdf.save(`receituario-${r.id}.pdf`);
      setMensagem("Receita gerada. Baixe o PDF, assine no GOV.BR e depois anexe o PDF assinado na lista abaixo.");
      setPrescricao(vazio); await carregar();
    } catch (e) { setMensagem(e?.response?.data?.error || e.message || "Erro ao gerar receita."); }
    finally { setBusy(false); }
  };

  const anexarAssinado = async (r, file) => {
    if (!file) return;
    setBusy(true); setMensagem("");
    try {
      if (file.type !== "application/pdf") throw new Error("Envie um arquivo PDF.");
      const upload = await base44.integrations.Core.UploadPrivateFile({ file });
      const res = await base44.functions.invoke("gerenciarReceituario", { acao: "anexar_assinatura", receituario_id: r.id, file_uri: upload.file_uri });
      setMensagem(res?.data?.aviso || "PDF recebido para validação.");
      await carregar();
    } catch (e) { setMensagem(e?.response?.data?.error || e.message); }
    finally { setBusy(false); }
  };

  const enviar = async (r) => {
    setBusy(true);
    try {
      const res = await base44.functions.invoke("gerenciarReceituario", { acao: "enviar", receituario_id: r.id, enviar_farmacia: r.compartilhar_farmacia === true });
      setMensagem(res?.data?.ok ? "Receita enviada ao paciente." : res?.data?.error || "Falha no envio.");
      await carregar();
    } catch (e) { setMensagem(e?.response?.data?.error || "Falha no envio."); }
    finally { setBusy(false); }
  };

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-teal-600" /></div>;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <header className="mb-6"><p className="text-xs uppercase tracking-wider text-teal-600 font-semibold">Portal profissional</p><h1 className="text-2xl font-bold text-slate-800 mt-1">Receituário eletrônico</h1><p className="text-sm text-slate-500 mt-1">Nutrição e fitoterapia - emissão, assinatura externa e envio seguro.</p></header>
      {mensagem && <div className="mb-4 p-3 rounded-xl bg-slate-100 text-sm text-slate-700">{mensagem}</div>}
      {prof && <div className="mb-5 p-4 rounded-xl border bg-white text-sm"><p className="font-semibold">{prof.nome_completo}</p><p className="text-slate-500">CRN: {prof.crn || "Não cadastrado"} · Situação: {prof.crn_ativo ? "Ativo validado" : "Pendente de validação"}</p><p className="text-slate-500">Habilitação em Fitoterapia: {prof.fitoterapia_status || "PENDENTE"}</p></div>}
      <form onSubmit={gerar} className="bg-white border rounded-2xl p-5 space-y-4">
        <h2 className="font-semibold text-slate-800 flex items-center gap-2"><FileText className="w-4 h-4 text-teal-600" /> Nova prescrição</h2>
        <div><label className="block text-xs font-medium mb-1">Paciente</label><select required value={pacienteId} onChange={(e)=>setPacienteId(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm"><option value="">Selecione</option>{pacientes.map(p=><option key={p.id} value={p.id}>{p.nome_completo}</option>)}</select></div>
        <div><label className="block text-xs font-medium mb-1">Tipo</label><select value={tipo} onChange={e=>setTipo(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm"><option value="fitoterapico">Fitoterápico</option><option value="planta_in_natura">Planta in natura / droga vegetal para infusão, decocção ou maceração em água</option></select></div>
        <div className="grid sm:grid-cols-2 gap-3">{[
          ["nomenclatura_botanica","Nomenclatura botânica *"],["nome_popular","Nome popular"],["parte_utilizada","Parte utilizada *"],["forma_extracao","Forma/meio de extração *"],["padronizacao","Padronização do marcador (quando disponível)"],["forma_farmaceutica","Forma farmacêutica *"],["via_administracao","Via de administração *"],["posologia","Posologia *"],["quantidade","Quantidade"],["observacoes","Observações"]
        ].map(([k,l])=><div key={k}><label className="block text-xs font-medium mb-1">{l}</label><input value={prescricao[k]} onChange={e=>alterar(k,e.target.value)} required={l.includes("*")} className="w-full border rounded-lg p-2.5 text-sm" /></div>)}</div>
        <div className="rounded-xl border border-slate-200 p-3 space-y-2">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={farmacia.enviar} onChange={e=>setFarmacia(v=>({...v,enviar:e.target.checked}))}/> Enviar também à farmácia de manipulação (opcional)</label>
          {farmacia.enviar && <><input value={farmacia.nome} onChange={e=>setFarmacia(v=>({...v,nome:e.target.value}))} placeholder="Nome da farmácia" className="w-full border rounded-lg p-2.5 text-sm"/><input type="email" value={farmacia.email} onChange={e=>setFarmacia(v=>({...v,email:e.target.value}))} placeholder="E-mail da farmácia" className="w-full border rounded-lg p-2.5 text-sm"/><label className="flex items-start gap-2 text-xs text-slate-600"><input type="checkbox" checked={farmacia.autorizado} onChange={e=>setFarmacia(v=>({...v,autorizado:e.target.checked}))}/> Confirmo que o paciente autorizou expressamente o compartilhamento desta receita e dos dados estritamente necessários com esta farmácia.</label></>}
        </div>
        <div className="text-xs text-slate-500 flex gap-2"><AlertTriangle className="w-4 h-4 flex-shrink-0" /> O sistema bloqueia fitoterápicos até a administração validar a habilitação registrada no CRN.</div>
        <button disabled={busy || !habilitado} className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold disabled:opacity-40">{busy ? "Processando..." : "Gerar PDF para assinatura"}</button>
        {!habilitado && <p className="text-xs text-amber-700">Emissão bloqueada: confirme CRN ativo e habilitação aprovada pela clínica.</p>}
      </form>
      {contexto?.role === "admin" && <section className="mt-6 bg-white border rounded-2xl p-4"><h2 className="font-semibold mb-3">Validação de profissionais</h2><p className="text-xs text-slate-500 mb-3">Confira CRN ativo e comprovante de habilitação em Fitoterapia antes de liberar prescrições.</p><div className="space-y-2">{profissionais.filter(p=>p.especialidade==="nutricao").map(p=><div key={p.id} className="border rounded-lg p-3 flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-medium">{p.nome_completo}</p><p className="text-xs text-slate-500">CRN {p.crn || "não informado"} · {p.fitoterapia_status || "PENDENTE"}</p></div><button onClick={async()=>{const evidencia=window.prompt("Informe a evidência conferida (CRN/documento, data e referência):");if(!evidencia)return;await base44.functions.invoke("gerenciarReceituario",{acao:"validar_habilitacao",profissional_id:p.id,resultado:"APROVADA",evidencia});await carregar();}} className="text-xs bg-emerald-600 text-white px-3 py-2 rounded-lg">Validar documentação</button></div>)}</div></section>}
      <section className="mt-7">
        <div className="flex justify-between items-center mb-3"><h2 className="font-semibold text-slate-800">Histórico de receituários</h2><button onClick={carregar} className="text-xs text-teal-700 flex items-center gap-1"><RefreshCw className="w-3 h-3"/> Atualizar</button></div>
        <div className="space-y-3">{receituarios.map(r=><article key={r.id} className="bg-white border rounded-xl p-4">
          <div className="flex justify-between gap-3"><div><p className="font-semibold text-sm">{r.paciente_nome}</p><p className="text-xs text-slate-500">{r.profissional_nome} · {r.crn}</p></div><span className="text-xs rounded-full bg-slate-100 px-2 py-1 h-fit">{labelStatus[r.status] || r.status}</span></div>
          {r.status === "AGUARDANDO_ASSINATURA" && <div className="mt-3"><label className="text-xs text-teal-700 flex items-center gap-2 cursor-pointer"><Upload className="w-4 h-4"/> Anexar PDF assinado no GOV.BR<input type="file" accept="application/pdf" className="hidden" onChange={e=>anexarAssinado(r,e.target.files?.[0])}/></label></div>}
          {r.status === "AGUARDANDO_VALIDACAO" && <><p className="mt-3 text-xs text-amber-700 flex gap-2"><AlertTriangle className="w-4 h-4"/> Aguardando conferência da assinatura no validador oficial do ITI.</p>{contexto?.role === "admin" && <div className="mt-2 flex gap-2"><button onClick={async()=>{const evidencia=window.prompt("Informe a evidência/resultado da validação no ITI:");if(!evidencia)return;await base44.functions.invoke("gerenciarReceituario",{acao:"validar_assinatura",receituario_id:r.id,resultado:"APROVADA",observacao:evidencia});await carregar();}} className="text-xs bg-emerald-600 text-white px-3 py-2 rounded-lg">Registrar validação aprovada</button><button onClick={async()=>{const evidencia=window.prompt("Informe o motivo da rejeição:");if(!evidencia)return;await base44.functions.invoke("gerenciarReceituario",{acao:"validar_assinatura",receituario_id:r.id,resultado:"REJEITADA",observacao:evidencia});await carregar();}} className="text-xs bg-rose-600 text-white px-3 py-2 rounded-lg">Rejeitar</button></div>}</>}
          {r.status === "VALIDADA" && <button onClick={()=>enviar(r)} disabled={busy} className="mt-3 text-xs bg-teal-600 text-white px-3 py-2 rounded-lg flex items-center gap-2"><Send className="w-3 h-3"/> Enviar ao paciente</button>}
        </article>)}</div>
      </section>
      <p className="mt-6 text-xs text-slate-400">A conferência da assinatura é manual nesta versão. O CDN não declara uma assinatura como válida automaticamente. A compatibilidade jurídica da assinatura GOV.BR com o requisito aplicável do CFN deve ser confirmada antes do uso clínico.</p>
    </div>
  );
}