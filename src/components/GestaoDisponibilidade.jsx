import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { CalendarClock, Loader2, Plus, Trash2, RefreshCw, Pencil, X } from "lucide-react";
import { useUserRole } from "@/hooks/useUserRole";

const DIAS = [
  { value: "segunda", label: "Segunda" },
  { value: "terca", label: "Terça" },
  { value: "quarta", label: "Quarta" },
  { value: "quinta", label: "Quinta" },
  { value: "sexta", label: "Sexta" },
  { value: "sabado", label: "Sábado" },
  { value: "domingo", label: "Domingo" },
];

const labelDia = (valor) => DIAS.find((d) => d.value === valor)?.label || valor;
const normalizarLista = (resultado) => Array.isArray(resultado)
  ? resultado
  : (resultado?.items || resultado?.entities || []);

export default function GestaoDisponibilidade() {
  const { isAdmin, isProfissional, profissionalId: meuId } = useUserRole();
  const [editando, setEditando] = useState(null);
  const [profissionais, setProfissionais] = useState([]);
  const [slots, setSlots] = useState([]);
  const [profissionalId, setProfissionalId] = useState("");
  const [dia, setDia] = useState("segunda");
  const [inicio, setInicio] = useState("08:00");
  const [fim, setFim] = useState("18:00");
  const [salvando, setSalvando] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const carregar = async () => {
    setCarregando(true);
    setErro("");
    try {
      const [profs, disponibilidades] = await Promise.all([
        isAdmin ? base44.entities.Profissional.filter({ ativo: true }, { limit: 500 }) :
          (meuId ? base44.entities.Profissional.filter({ id: meuId }, { limit: 1 }) : Promise.resolve([])),
        isAdmin ? base44.entities.Disponibilidade.list() :
          (meuId ? base44.entities.Disponibilidade.filter({ profissional_id: meuId }) : Promise.resolve([])),
      ]);
      const listaProfs = normalizarLista(profs);
      const listaDisponibilidades = normalizarLista(disponibilidades);
      setProfissionais(listaProfs);
      setSlots(listaDisponibilidades);
      setProfissionalId((atual) => (
        listaProfs.some((p) => p.id === atual) ? atual : (listaProfs[0]?.id || "")
      ));
    } catch (e) {
      setErro(e?.response?.data?.error || e?.message || "Não foi possível carregar os horários cadastrados.");
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => { if (isAdmin || isProfissional) carregar(); }, [isAdmin, isProfissional, meuId]);

  useEffect(() => {
    const unsubscribe = base44.entities.Disponibilidade.subscribe(() => carregar());
    return unsubscribe;
  }, []);

  const slotsDoProfissional = useMemo(() => {
    if (!profissionalId) return [];
    return slots
      .filter((s) => String(s.profissional_id || "") === profissionalId)
      .sort((a, b) => {
        const ordem = DIAS.findIndex((d) => d.value === a.dia_semana) - DIAS.findIndex((d) => d.value === b.dia_semana);
        return ordem || String(a.horario_inicio || "").localeCompare(String(b.horario_inicio || ""));
      });
  }, [slots, profissionalId]);

  const adicionar = async () => {
    const prof = profissionais.find((p) => p.id === profissionalId);
    if (!prof) return;
    if (!isAdmin && (!isProfissional || prof.id !== meuId)) return;
    if (!inicio || !fim || inicio >= fim) {
      setErro("O horário final precisa ser posterior ao horário inicial.");
      return;
    }
    if (slotsDoProfissional.some(s => s.id !== editando && s.dia_semana === dia &&
      inicio < String(s.horario_fim).slice(0,5) && String(s.horario_inicio).slice(0,5) < fim)) {
      setErro("Este intervalo se sobrepõe a outro horário cadastrado.");
      return;
    }
    setSalvando(true);
    setErro("");
    try {
      const dados = {
        profissional_id: prof.id,
        profissional_nome: prof.nome_completo,
        dia_semana: dia,
        horario_inicio: inicio,
        horario_fim: fim,
      };
      const resposta = await base44.functions.invoke("gerenciarDisponibilidade", { ...dados, acao: editando ? "editar" : "criar", id: editando || undefined });
      if (!resposta?.data?.ok) throw new Error(resposta?.data?.error || "Não foi possível salvar o horário.");
      setEditando(null);
      await carregar();
    } catch (e) {
      setErro(e?.response?.data?.error || e?.message || "Não foi possível salvar a disponibilidade.");
    } finally {
      setSalvando(false);
    }
  };

  const remover = async (id) => {
    setErro("");
    try {
      const resposta = await base44.functions.invoke("gerenciarDisponibilidade", { acao: "excluir", id, profissional_id: profissionalId });
      if (!resposta?.data?.ok) throw new Error(resposta?.data?.error || "Não foi possível excluir o horário.");
      await carregar();
    } catch (e) {
      setErro(e?.response?.data?.error || e?.message || "Não foi possível remover este horário.");
    }
  };

  const inputClass =
    "rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-teal-400";

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4 sm:p-6">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-start gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-teal-50 flex items-center justify-center flex-shrink-0">
            <CalendarClock className="w-4 h-4 text-teal-600" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-slate-800">Dias e horários disponíveis</h2>
            <p className="text-xs text-slate-500 mt-0.5">Defina e consulte a disponibilidade de cada profissional.</p>
          </div>
        </div>
        <button type="button" onClick={carregar} disabled={carregando} aria-label="Atualizar disponibilidades" className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50">
          <RefreshCw className={`w-4 h-4 ${carregando ? "animate-spin" : ""}`} />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2">
        <select value={profissionalId} disabled={!isAdmin || !!editando} onChange={(e) => setProfissionalId(e.target.value)} className={inputClass}>
          {profissionais.length === 0 && <option value="">Nenhum profissional ativo</option>}
          {profissionais.map((p) => <option key={p.id} value={p.id}>{p.nome_completo}</option>)}
        </select>
        <select value={dia} onChange={(e) => setDia(e.target.value)} className={inputClass}>
          {DIAS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        <input type="time" value={inicio} onChange={(e) => setInicio(e.target.value)} className={inputClass} />
        <input type="time" value={fim} onChange={(e) => setFim(e.target.value)} className={inputClass} />
        <button type="button" onClick={adicionar} disabled={salvando || carregando || !profissionalId} className="col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 text-sm font-semibold bg-teal-600 text-white px-4 py-2.5 rounded-xl hover:bg-teal-700 transition-colors disabled:opacity-50">
          {salvando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          {editando ? "Salvar alteração" : "Adicionar"}
        </button>
      </div>

      {editando && <button type="button" className="mt-2 text-sm text-slate-600" onClick={() => { setEditando(null); setErro(""); }}><X className="inline w-4 h-4"/> Cancelar edição</button>}
      {erro && <p role="alert" className="mt-3 text-xs text-rose-600">{erro}</p>}

      <div className="mt-4 space-y-2">
        {carregando ? (
          <div className="flex justify-center py-4"><Loader2 className="w-5 h-5 animate-spin text-teal-400" /></div>
        ) : slotsDoProfissional.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-3">Nenhum horário cadastrado para este profissional.</p>
        ) : (
          slotsDoProfissional.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-3 bg-slate-50 rounded-xl px-3 py-2">
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-700 truncate">
                  {profissionais.find((p) => p.id === s.profissional_id)?.nome_completo || s.profissional_nome || "Profissional"}
                </p>
                <p className="text-xs text-slate-500">{labelDia(s.dia_semana)} · {String(s.horario_inicio || "").slice(0, 5)} às {String(s.horario_fim || "").slice(0, 5)}</p>
              </div>
              <button type="button" aria-label="Editar horário" onClick={() => {
                setEditando(s.id); setDia(s.dia_semana);
                setInicio(String(s.horario_inicio || "").slice(0,5));
                setFim(String(s.horario_fim || "").slice(0,5)); setErro("");
              }} className="w-8 h-8 rounded-lg text-teal-600 hover:bg-teal-50 flex items-center justify-center"><Pencil className="w-4 h-4"/></button>
              <button type="button" onClick={() => { if (window.confirm("Remover este horário de atendimento?")) { setEditando(null); remover(s.id); } }} aria-label="Remover horário" className="w-8 h-8 rounded-lg text-rose-500 hover:bg-rose-50 flex items-center justify-center flex-shrink-0">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}