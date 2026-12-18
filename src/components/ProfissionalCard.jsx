import React from "react";
import PrivateImage from "@/components/PrivateImage";
import { Stethoscope, Check } from "lucide-react";

const especialidadeLabels = {
  geral: "Geral",
  nutricao: "Nutrição",
  psicologia: "Psicologia",
  fisioterapia: "Fisioterapia",
  medicina: "Medicina",
  odontologia: "Odontologia",
  enfermagem: "Enfermagem",
  fonoaudiologia: "Fonoaudiologia",
  emagrecimento: "Emagrecimento",
  ganho_massa: "Ganho de massa",
  saude_clinica: "Saúde clínica",
  esportivo: "Esportivo",
};

export default function ProfissionalCard({ profissional, selected, onClick, compact }) {
  const isInteractive = !!onClick;
  const Wrapper = isInteractive ? "button" : "div";

  return (
    <Wrapper
      onClick={onClick}
      className={`flex ${compact ? "flex-col items-center text-center gap-2 min-w-[120px]" : "items-start gap-3"} p-4 rounded-2xl border-2 transition-all text-left ${
        selected
          ? "border-emerald-500 bg-emerald-50 shadow-md"
          : "border-slate-100 bg-white hover:border-emerald-300"
      } ${isInteractive ? "cursor-pointer" : ""}`}
    >
      <div className={`rounded-full overflow-hidden bg-slate-100 flex items-center justify-center flex-shrink-0 ${compact ? "w-16 h-16" : "w-14 h-14"}`}>
        {profissional.foto_url ? (
          <PrivateImage uri={profissional.foto_url} className="w-full h-full" fittingType="fill" />
        ) : (
          <Stethoscope className={`text-slate-300 ${compact ? "w-7 h-7" : "w-6 h-6"}`} />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-slate-800 text-sm leading-tight truncate">{profissional.nome_completo}</h3>
        <p className="text-xs text-emerald-600 mt-0.5">{especialidadeLabels[profissional.especialidade] || "Geral"}</p>
        {!compact && profissional.bio && (
          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed line-clamp-2">{profissional.bio}</p>
        )}
      </div>
      {selected && !compact && (
        <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center flex-shrink-0">
          <Check className="w-3 h-3 text-white" />
        </div>
      )}
    </Wrapper>
  );
}