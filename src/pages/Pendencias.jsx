import React from "react";
import { CheckCircle2 } from "lucide-react";

export default function Pendencias() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex items-center gap-2 mb-5">
        <CheckCircle2 className="w-5 h-5 text-emerald-500" />
        <h1 className="font-display text-2xl font-bold text-slate-800">Pendências</h1>
      </div>
      <div className="bg-emerald-50/60 rounded-2xl border border-emerald-100 p-8 text-center">
        <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
        <p className="text-sm font-medium text-slate-700">Nenhuma pendência no momento.</p>
        <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
          Agendamento, pagamento via Mercado Pago e lembretes de consulta já estão configurados.
        </p>
      </div>
    </div>
  );
}