import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Receipt, Loader2, Search, QrCode } from "lucide-react";
import ComprovanteCard from "@/components/ComprovanteCard";

export default function Comprovantes() {
  const [comprovantes, setComprovantes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const load = () => base44.entities.ComprovanteConsulta.list("-created_date", 200)
      .then(setComprovantes)
      .catch(() => setComprovantes([]))
      .finally(() => setLoading(false));
    load();
    const handleRealtime = (event) => {
      if (["ComprovanteConsulta", "*"].includes(event.detail?.entityName)) load();
    };
    window.addEventListener("base44:realtime", handleRealtime);
    return () => window.removeEventListener("base44:realtime", handleRealtime);
  }, []);

  const filtered = comprovantes.filter(
    (c) => !search ||
      (c.paciente_nome || "").toLowerCase().includes(search.toLowerCase()) ||
      (c.codigo_unico || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <h1 className="font-display text-2xl font-bold text-slate-800 mb-1">Comprovantes</h1>
      <p className="text-sm text-slate-500 mb-5">Comprovantes de consultas pagas com QR Code.</p>

      <div className="relative mb-5">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por paciente ou código..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-emerald-400" /></div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12">
          <Receipt className="w-10 h-10 text-slate-200 mx-auto mb-3" />
          <p className="text-sm text-slate-400">Nenhum comprovante encontrado.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((c) => (
            <div key={c.id} className="bg-white rounded-xl border border-slate-100 p-4 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-slate-800 text-sm truncate">{c.paciente_nome || "—"}</h3>
                  {c.profissional_nome && <p className="text-xs text-slate-400 truncate">{c.profissional_nome}</p>}
                  <p className="text-xs text-slate-500 mt-0.5">
                    {c.data && new Date(c.data + "T00:00").toLocaleDateString("pt-BR")} • {c.horario}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5 font-mono">{c.codigo_unico}</p>
                </div>
                <button
                  onClick={() => setSelected(selected?.id === c.id ? null : c)}
                  className="flex items-center gap-1.5 text-xs bg-slate-100 text-slate-700 px-3 py-2 rounded-lg font-medium hover:bg-slate-200 transition-all flex-shrink-0"
                >
                  <QrCode className="w-3.5 h-3.5" /> {selected?.id === c.id ? "Ocultar" : "Ver"}
                </button>
              </div>
              {selected?.id === c.id && (
                <div className="mt-3 pt-3 border-t border-slate-50">
                  <ComprovanteCard comprovante={c} consulta={c} />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}