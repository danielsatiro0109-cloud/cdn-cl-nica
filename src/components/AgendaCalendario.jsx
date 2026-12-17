import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Calendar } from "@/components/ui/calendar";
import { Clock, User, Loader2, Video, MapPin, CalendarDays } from "lucide-react";
import StatusBadge from "@/components/StatusBadge";

const iso = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const asList = (res) => (Array.isArray(res) ? res : res?.items || []);

export default function AgendaCalendario() {
  const hoje = new Date();
  const [selected, setSelected] = useState(hoje);
  const [mes, setMes] = useState(new Date(hoje.getFullYear(), hoje.getMonth(), 1));
  const [consultasMes, setConsultasMes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const unsubscribe = base44.entities.Consulta.subscribe(() => setTick((t) => t + 1));
    return unsubscribe;
  }, []);

  useEffect(() => {
    const inicio = iso(new Date(mes.getFullYear(), mes.getMonth(), 1));
    const fim = iso(new Date(mes.getFullYear(), mes.getMonth() + 1, 0));
    base44.entities.Consulta
      .filter({ data: { $gte: inicio, $lte: fim } }, { limit: 300 })
      .then((res) => setConsultasMes(asList(res)))
      .catch(() => setConsultasMes([]))
      .finally(() => setLoading(false));
  }, [mes, tick]);

  const diaISO = iso(selected);
  const doDia = consultasMes
    .filter((c) => c.data === diaISO)
    .sort((a, b) => (a.horario || "").localeCompare(b.horario || ""));

  const diasComConsulta = [...new Set(consultasMes.map((c) => c.data))].map((d) => new Date(`${d}T00:00`));

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 sm:p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-lg font-bold text-slate-800 flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-emerald-500" /> Agenda do dia
        </h2>
        <span className="text-xs text-slate-400">
          {selected.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })}
        </span>
      </div>

      <div className="flex justify-center">
        <Calendar
          mode="single"
          selected={selected}
          onSelect={(d) => d && setSelected(d)}
          month={mes}
          onMonthChange={setMes}
          modifiers={{ comConsulta: diasComConsulta }}
          modifiersClassNames={{ comConsulta: "bg-emerald-100 text-emerald-700 font-semibold rounded-md" }}
          className="rounded-xl"
        />
      </div>

      <div className="mt-5 pt-4 border-t border-slate-50">
        {loading ? (
          <div className="flex justify-center py-6"><Loader2 className="w-5 h-5 animate-spin text-emerald-400" /></div>
        ) : doDia.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-6">Nenhuma consulta nesta data.</p>
        ) : (
          <div className="space-y-2">
            {doDia.map((c) => (
              <div key={c.id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 p-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1 text-sm font-bold text-emerald-600">
                      <Clock className="w-3.5 h-3.5" /> {c.horario}
                    </span>
                    <span className="text-xs text-slate-400">{c.duracao_minutos || 60} min</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-800 flex items-center gap-1.5 mt-0.5">
                    <User className="w-3.5 h-3.5 text-slate-400" /> {c.paciente_nome}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">{c.tipo_consulta}</p>
                  <span className="flex items-center gap-1 text-xs text-slate-400 mt-1 capitalize">
                    {c.modalidade === "online" ? <Video className="w-3 h-3" /> : <MapPin className="w-3 h-3" />}
                    {c.modalidade === "online" ? "Online" : "Presencial"}
                  </span>
                </div>
                <StatusBadge status={c.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}