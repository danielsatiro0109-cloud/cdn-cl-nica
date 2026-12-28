import React from "react";
import { Link } from "react-router-dom";
import { Clock, Loader2, MessageCircle, RefreshCw, Video } from "lucide-react";
import StatusBadge from "@/components/StatusBadge";

export default function ConsultaLinha({ consulta, onGerarLink, gerando, nutricionista }) {
  const telefone = String(consulta.paciente_telefone || "").replace(/\D/g, "");
  const whatsapp = telefone ? `https://wa.me/55${telefone}` : null;
  const podeEntrar = consulta.status === "PAGA" && consulta.meet_link;

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 text-sm font-bold text-teal-600">
              <Clock className="w-3.5 h-3.5" /> {consulta.horario}
            </span>
            <span className="text-xs text-slate-400">{consulta.duracao_minutos || 60} min</span>
          </div>
          <p className="font-semibold text-slate-800 text-sm mt-1 truncate">{consulta.paciente_nome}</p>
          <p className="text-xs text-slate-500">{consulta.tipo_consulta || "Consulta"}</p>
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1a9c50] mt-2 hover:underline"
            >
              <MessageCircle className="w-3.5 h-3.5" /> {consulta.paciente_telefone}
            </a>
          )}
        </div>
        <StatusBadge status={consulta.status} />
      </div>

      {(podeEntrar || consulta.status === "PAGA") && (
        <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-slate-50">
          {nutricionista && <Link to={"/anamnese?consulta=" + encodeURIComponent(consulta.id)} className="text-xs font-medium text-emerald-700 underline">Anamnese nutricional</Link>}
          {podeEntrar && (
            <a
              href={consulta.meet_link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs bg-teal-500 text-white px-3 py-1.5 rounded-lg font-medium hover:bg-teal-600 transition-all"
            >
              <Video className="w-3.5 h-3.5" /> Entrar no Meet
            </a>
          )}
          {!consulta.meet_link && (
            <button
              onClick={() => onGerarLink(consulta)}
              disabled={gerando}
              className="inline-flex items-center gap-1.5 text-xs bg-slate-100 text-slate-700 px-3 py-1.5 rounded-lg font-medium hover:bg-slate-200 transition-all disabled:opacity-50"
            >
              {gerando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              Gerar link
            </button>
          )}
        </div>
      )}
    </div>
  );
}