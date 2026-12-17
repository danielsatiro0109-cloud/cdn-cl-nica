import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { CalendarClock, Loader2, Plus, Trash2 } from "lucide-react";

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

export default function GestaoDisponibilidade() {
  const [profissionais, setProfissionais] = useState([]);
  const [slots, setSlots] = useState([]);
  const [profissionalId, setProfissionalId] = useState("");
  const [dia, setDia] = useState("segunda");
  const [inicio, setInicio] = useState("08:00");
  const [fim, setFim] = useState("18:00");
  const [salvando, setSalvando] = useState(false);
  const [carregando, setCarregando] = useState(true);

  const carregar = async () => {
    const [profs, disp] = await Promise.all([
      base44.entities.Profissional.filter({ ativo: true }).catch(() => []),
      base44.entities.Disponibilidade.list().catch(() => []),
    ]);
    const listaProfs = profs?.items || profs || [];
    setProfissionais(listaProfs);
    setSlots(disp?.items || disp || []);
    setProfissionalId((atual) => atual || listaProfs[0]?.id || "");
    setCarregando(false);
  };

  useEffect(() => { carregar(); }, []);

  useEffect(() => {
    const unsubscribe = base44.entities.Disponibilidade.subscribe(() => carregar());
    return unsubscribe;
  }, []);

  const adicionar = async () => {
    const prof = profissionais.find((p) => p.id === profissionalId);
    if (!prof) return;
    setSalvando(true);
    try {
      await base44.entities.Disponibilidade.create({
        profissional_id: prof.id,
        profissional_nome: prof.nome_completo,
        dia_semana: dia,
        horario_inicio: inicio,
        horario_fim: fim,
      });
      await carregar();
    } finally {
      setSalvando(false);
    }
  };

  const remover = async (id) => {
    await base44.entities.Disponibilidade.delete(id);
    carregar();
  };

  const inputClass =
    "rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-teal-400";

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4 sm:p-6">
      <div className="flex items-start gap-2.5 mb-4">
        <div className="w-9 h-9 rounded-xl bg-teal-50 flex items-center justify-center flex-shrink-0">
          <CalendarClock className="w-4 h-4 text-teal-600" />
        </div>
        <div>
          <h2 className="font-display text-base font-bold text-slate-800">Dias e horários disponíveis</h2>
          <p className="text-xs text-slate-500 mt-0.5">Defina a disponibilidade de cada profissional.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2">
        <select
          value={profissionalId}
          onChange={(e) => setProfissionalId(e.target.value)}
          className={inputClass}
        >
          {profissionais.length === 0 && <option value="">Nenhum profissional ativo</option>}
          {profissionais.map((p) => (
            <option key={p.id} value={p.id}>{p.nome_completo}</option>
          ))}
        </select>
        <select value={dia} onChange={(e) => setDia(e.target.value)} className={inputClass}>
          {DIAS.map((d) => (
            <option key={d.value} value={d.value}>{d.label}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        <input type="time" value={inicio} onChange={(e) => setInicio(e.target.value)} className={inputClass} />
        <input type="time" value={fim} onChange={(e) => setFim(e.target.value)} className={inputClass} />
        <button
          type="button"
          onClick={adicionar}
          disabled={salvando || !profissionalId}
          className="col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 text-sm font-semibold bg-teal-600 text-white px-4 py-2.5 rounded-xl hover:bg-teal-700 transition-colors disabled:opacity-50"
        >
          {salvando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          Adicionar
        </button>
      </div>

      <div className="mt-4 space-y-2">
        {carregando ? (
          <div className="flex justify-center py-4">
            <Loader2 className="w-5 h-5 animate-spin text-teal-400" />
          </div>
        ) : slots.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-3">Nenhum horário cadastrado.</p>
        ) : (
          slots.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-3 bg-slate-50 rounded-xl px-3 py-2">
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-700 truncate">{s.profissional_nome}</p>
                <p className="text-xs text-slate-500">
                  {labelDia(s.dia_semana)} · {s.horario_inicio} às {s.horario_fim}
                </p>
              </div>
              <button
                type="button"
                onClick={() => remover(s.id)}
                aria-label="Remover horário"
                className="w-8 h-8 rounded-lg text-rose-500 hover:bg-rose-50 flex items-center justify-center flex-shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}