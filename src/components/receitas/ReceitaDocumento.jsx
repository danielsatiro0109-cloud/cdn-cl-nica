import React from "react";

const tipoLabels = {
  formula_manipulada: "Fórmula manipulada",
  fitoterapico: "Fitoterápico",
};

const formatarData = (data) => {
  const partes = String(data || "").split("-");
  if (partes.length !== 3) return data || "";
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
};

export default function ReceitaDocumento({ receita }) {
  if (!receita) return null;
  const itens = Array.isArray(receita.itens) ? receita.itens : [];

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
      <div className="text-center border-b border-slate-100 pb-4 mb-4">
        <p className="text-sm font-bold text-slate-800 tracking-wide">PORTAL NUTRICLIN</p>
        <p className="text-xs text-slate-500 mt-0.5">Receituário — {tipoLabels[receita.tipo] || receita.tipo}</p>
        <p className="text-[11px] text-slate-400 mt-1">
          {receita.codigo} • {formatarData(receita.data)}
        </p>
      </div>

      <div className="text-xs text-slate-600 space-y-1 mb-4">
        <p><span className="text-slate-400">Paciente:</span> <strong>{receita.paciente_nome}</strong></p>
        <p><span className="text-slate-400">Profissional:</span> {receita.profissional_nome} — {receita.profissional_registro}</p>
      </div>

      <div className="space-y-3">
        {itens.map((item, indice) => (
          <div key={indice} className="border border-slate-100 rounded-xl p-3">
            <p className="text-sm font-semibold text-slate-800">
              {indice + 1}. {item.nome}
            </p>
            <div className="text-xs text-slate-600 mt-1 space-y-0.5">
              {item.concentracao && <p><span className="text-slate-400">Concentração:</span> {item.concentracao}</p>}
              {item.forma && <p><span className="text-slate-400">Forma:</span> {item.forma}</p>}
              {item.quantidade && <p><span className="text-slate-400">Quantidade:</span> {item.quantidade}</p>}
              {item.posologia && <p><span className="text-slate-400">Posologia:</span> {item.posologia}</p>}
            </div>
          </div>
        ))}
      </div>

      {receita.orientacoes && (
        <div className="mt-4 border-t border-slate-100 pt-3">
          <p className="text-xs font-semibold text-slate-700 mb-1">Orientações</p>
          <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">{receita.orientacoes}</p>
        </div>
      )}

      <div className="mt-6 border-t border-slate-100 pt-4 text-center">
        {receita.status === "assinada" ? (
          <>
            <p className="text-xs font-medium text-emerald-700">Assinada digitalmente no GOV.BR</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {receita.assinado_em ? new Date(receita.assinado_em).toLocaleString("pt-BR") : ""}
            </p>
          </>
        ) : (
          <p className="text-xs font-medium text-amber-700">
            Documento ainda não assinado — assinatura obrigatória pelo GOV.BR
          </p>
        )}
        <p className="text-[11px] text-slate-400 mt-2">{receita.profissional_nome} — {receita.profissional_registro}</p>
      </div>
    </div>
  );
}