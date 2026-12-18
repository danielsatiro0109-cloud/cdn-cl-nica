import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { BadgeCheck, AlertCircle, Loader2, CalendarDays, Clock, Stethoscope } from "lucide-react";

export default function ValidarComprovante() {
  const { codigo } = useParams();
  const [dados, setDados] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    base44.functions
      .invoke("validarComprovante", { codigo })
      .then((res) => setDados(res?.data?.valido ? res.data : null))
      .catch(() => setDados(null))
      .finally(() => setLoading(false));
  }, [codigo]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <div className="flex items-center gap-2 mb-4">
          <BadgeCheck className="w-5 h-5 text-emerald-600" />
          <h1 className="font-display text-base font-bold text-slate-800">Validação de comprovante</h1>
        </div>

        {loading ? (
          <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-emerald-500" /></div>
        ) : !dados ? (
          <div className="text-center py-4">
            <AlertCircle className="w-10 h-10 text-rose-400 mx-auto mb-2" />
            <p className="text-sm text-slate-600">Comprovante não encontrado.</p>
          </div>
        ) : (
          <div className="space-y-3 text-sm">
            <div className="bg-emerald-50 text-emerald-700 rounded-xl px-3 py-2 text-xs font-medium">
              Comprovante válido
            </div>
            <div className="flex justify-between">
              <span className="flex items-center gap-1 text-slate-400"><CalendarDays className="w-3.5 h-3.5" /> Data</span>
              <span className="font-medium text-slate-700">
                {dados.data ? new Date(`${dados.data}T00:00`).toLocaleDateString("pt-BR") : "-"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="flex items-center gap-1 text-slate-400"><Clock className="w-3.5 h-3.5" /> Horário</span>
              <span className="font-medium text-slate-700">{dados.horario || "-"}</span>
            </div>
            <div className="flex justify-between">
              <span className="flex items-center gap-1 text-slate-400"><Stethoscope className="w-3.5 h-3.5" /> Profissional</span>
              <span className="font-medium text-slate-700 text-right">{dados.profissional_nome || "-"}</span>
            </div>
          </div>
        )}

        <Link to="/" className="block text-center text-xs text-emerald-600 font-medium mt-6 hover:underline">
          Ir para a página inicial
        </Link>
      </div>
    </div>
  );
}