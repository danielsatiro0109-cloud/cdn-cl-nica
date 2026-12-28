import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import PrivateImage from "@/components/PrivateImage";
import { Stethoscope, Loader2 } from "lucide-react";

export default function EscolherProfissional({ onEscolhido, onCancelar }) {
  const [lista, setLista] = useState([]);
  const [selecionado, setSelecionado] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [erro, setErro] = useState("");
  useEffect(() => {
    let ativo = true;
    base44.functions.invoke("indicacaoPaciente", { acao: "catalogo" })
      .then(r => { if (ativo) setLista(r?.data?.profissionais || []); })
      .catch(() => { if (ativo) setErro("Não foi possível carregar os profissionais."); })
      .finally(() => { if (ativo) setLoading(false); });
    return () => { ativo = false; };
  }, []);
  async function confirmar() {
    if (!selecionado || saving) return;
    setSaving(true); setErro("");
    try {
      const r = await base44.functions.invoke("indicacaoPaciente", { acao: "escolher", profissional_id: selecionado });
      if (!r?.data?.profissional) throw new Error("Não foi possível vincular.");
      onEscolhido(r.data.profissional);
    } catch (e) { setErro(e?.response?.data?.error || "Não foi possível vincular. Tente novamente."); }
    finally { setSaving(false); }
  }
  return <section className="bg-white border rounded-2xl p-5 mb-6 space-y-4">
    <h2 className="text-xl font-bold text-slate-800">Escolha seu profissional</h2>
    <p className="text-sm text-slate-500">Selecione um profissional para vincular ao seu cadastro. Seu histórico de consultas será preservado.</p>
    {loading && <Loader2 className="animate-spin text-emerald-600" />}
    {erro && <p className="text-sm text-rose-600">{erro}</p>}
    {!loading && !erro && lista.length === 0 && <p className="text-sm">Nenhum profissional disponível no momento.</p>}
    {lista.map(p => <button type="button" key={p.id} onClick={() => setSelecionado(p.id)}
      className={`w-full flex items-center gap-3 text-left p-3 border rounded-xl ${selecionado === p.id ? "border-emerald-500 bg-emerald-50" : "border-slate-200"}`}>
      <div className="w-14 h-14 rounded-full overflow-hidden bg-slate-100 flex items-center justify-center">
        {p.foto_url ? <PrivateImage uri={p.foto_url} className="w-full h-full" fittingType="fill" /> : <Stethoscope className="text-slate-400" />}
      </div>
      <div className="flex-1"><strong>{p.nome_completo}</strong><p className="text-sm capitalize text-emerald-700">{p.especialidade}</p>
        {p.bio && <p className="text-xs text-slate-500">{p.bio}</p>}
        {p.valor_consulta != null && <p className="text-xs text-slate-600">Consulta: {Number(p.valor_consulta).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</p>}
      </div>
    </button>)}
    <button type="button" disabled={!selecionado || saving} onClick={confirmar} className="w-full bg-emerald-600 text-white rounded-xl py-3 font-medium disabled:opacity-40">{saving ? "Vinculando..." : "Confirmar profissional"}</button>
    {onCancelar && <button type="button" onClick={onCancelar} className="text-sm text-slate-500">Cancelar</button>}
  </section>;
}
