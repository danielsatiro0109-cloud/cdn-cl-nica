import React from "react";

const statusConfig = {
  aguardando_pagamento: { label: "Aguardando pagamento", className: "bg-amber-100 text-amber-700 border-amber-200" },
  pago: { label: "Pago", className: "bg-blue-100 text-blue-700 border-blue-200" },
  confirmada: { label: "Confirmada", className: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  cancelada: { label: "Cancelada", className: "bg-rose-100 text-rose-700 border-rose-200" },
  concluida: { label: "Concluída", className: "bg-slate-100 text-slate-600 border-slate-200" },
};

export default function StatusBadge({ status }) {
  const cfg = statusConfig[status] || { label: status, className: "bg-slate-100 text-slate-600 border-slate-200" };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cfg.className}`}>
      {cfg.label}
    </span>
  );
}