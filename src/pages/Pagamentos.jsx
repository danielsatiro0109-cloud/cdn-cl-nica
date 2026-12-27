import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Wallet, Loader2, Search } from "lucide-react";

const formatCurrency = (v) => `R$ ${Number(v || 0).toFixed(2)}`;

const statusConfig = {
  pendente: { label: "Pendente", className: "bg-amber-100 text-amber-700 border-amber-200" },
  aprovado: { label: "Aprovado", className: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  cancelado: { label: "Cancelado", className: "bg-rose-100 text-rose-700 border-rose-200" },
};

export default function Pagamentos() {
  const [pagamentos, setPagamentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    base44.entities.Pagamento.list("-created_date", 200)
      .then(setPagamentos)
      .catch(() => setPagamentos([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = pagamentos
    .filter((p) => filter === "all" || p.status === filter)
    .filter((p) => !search || (p.paciente_nome || "").toLowerCase().includes(search.toLowerCase()));

  const stats = {
    total: pagamentos.length,
    aprovado: pagamentos.filter((p) => p.status === "aprovado").length,
    pendente: pagamentos.filter((p) => p.status === "pendente").length,
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <h1 className="font-display text-2xl font-bold text-slate-800 mb-1">Pagamentos</h1>
      <p className="text-sm text-slate-500 mb-5">Histórico de pagamentos e status.</p>

      <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-5">
        {[
          { label: "Total", value: stats.total, color: "text-slate-800", bg: "bg-slate-50" },
          { label: "Aprovados", value: stats.aprovado, color: "text-emerald-600", bg: "bg-emerald-50" },
          { label: "Pendentes", value: stats.pendente, color: "text-amber-600", bg: "bg-amber-50" },
        ].map((s, i) => (
          <div key={i} className={`rounded-xl ${s.bg} p-3 text-center`}>
            <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-[10px] text-slate-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-2 mb-5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por paciente..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
          />
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 bg-white"
        >
          <option value="all">Todos</option>
          <option value="pendente">Pendentes</option>
          <option value="aprovado">Aprovados</option>
          <option value="cancelado">Cancelados</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-emerald-400" /></div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12">
          <Wallet className="w-10 h-10 text-slate-200 mx-auto mb-3" />
          <p className="text-sm text-slate-400">Nenhum pagamento encontrado.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((p) => {
            const cfg = statusConfig[p.status] || { label: p.status, className: "bg-slate-100 text-slate-600 border-slate-200" };
            return (
              <div key={p.id} className="bg-white rounded-xl border border-slate-100 p-4 shadow-sm flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-slate-800 text-sm truncate">{p.paciente_nome || "—"}</h3>
                  {p.profissional_nome && <p className="text-xs text-slate-400 truncate">{p.profissional_nome}</p>}
                  <p className="text-xs text-slate-500 mt-0.5">
                    {p.metodo === "pix" ? "Pix" : p.metodo === "manual" ? "Baixa manual" : "Cartão"} • {new Date(p.created_date).toLocaleDateString("pt-BR")}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="font-bold text-slate-800 text-sm">{formatCurrency(p.valor)}</p>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${cfg.className}`}>
                    {cfg.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}