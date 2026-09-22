import React from "react";
import { Clock, Video, MapPin, Check } from "lucide-react";

export default function ServicoCard({ servico, selected, onClick }) {
  const modalidadeIcon = servico.modalidade === "online" ? Video : servico.modalidade === "presencial" ? MapPin : Clock;

  return (
    <button
      onClick={onClick}
      className={`w-full text-left rounded-2xl border-2 p-4 transition-all ${
        selected
          ? "border-emerald-500 bg-emerald-50 shadow-md"
          : "border-slate-100 bg-white hover:border-emerald-300 hover:shadow-sm"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <h3 className="font-semibold text-slate-800 text-sm leading-tight">{servico.nome}</h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2">{servico.descricao}</p>
          <div className="flex items-center gap-3 mt-3 flex-wrap">
            <span className="flex items-center gap-1 text-xs text-slate-500">
              <Clock className="w-3.5 h-3.5" /> {servico.duracao_minutos} min
            </span>
            <span className="flex items-center gap-1 text-xs text-slate-500 capitalize">
              {React.createElement(modalidadeIcon, { className: "w-3.5 h-3.5" })}
              {servico.modalidade}
            </span>
          </div>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="font-bold text-emerald-600 text-lg leading-none">
            R$ {Number(servico.valor).toFixed(0)}
          </p>
          {selected && (
            <div className="mt-2 w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center">
              <Check className="w-3 h-3 text-white" />
            </div>
          )}
        </div>
      </div>
    </button>
  );
}