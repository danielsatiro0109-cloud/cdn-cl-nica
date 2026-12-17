import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const DIAS_SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

const iso = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export default function AgendaCalendarioMensal({ value, onChange, contagens = {}, onMonthChange }) {
  const selecionado = value || iso(new Date());
  const [anoSel, mesSel] = selecionado.split("-").map(Number);
  const [cursor, setCursor] = useState({ ano: anoSel, mes: mesSel - 1 });

  useEffect(() => {
    setCursor({ ano: anoSel, mes: mesSel - 1 });
  }, [anoSel, mesSel]);

  useEffect(() => {
    onMonthChange?.({ ano: cursor.ano, mes: cursor.mes });
  }, [cursor, onMonthChange]);

  const hoje = iso(new Date());
  const primeiroDia = new Date(cursor.ano, cursor.mes, 1);
  const inicio = new Date(cursor.ano, cursor.mes, 1 - primeiroDia.getDay());
  const dias = Array.from(
    { length: 42 },
    (_, i) => new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i)
  );

  const navegar = (delta) => {
    const d = new Date(cursor.ano, cursor.mes + delta, 1);
    setCursor({ ano: d.getFullYear(), mes: d.getMonth() });
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-base font-bold text-slate-800">
          {MESES[cursor.mes]} {cursor.ano}
        </h2>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => navegar(-1)}
            aria-label="Mês anterior"
            className="w-8 h-8 rounded-lg border border-slate-200 text-slate-500 flex items-center justify-center hover:bg-slate-50 hover:text-teal-600 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => navegar(1)}
            aria-label="Próximo mês"
            className="w-8 h-8 rounded-lg border border-slate-200 text-slate-500 flex items-center justify-center hover:bg-slate-50 hover:text-teal-600 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-1">
        {DIAS_SEMANA.map((dia) => (
          <div key={dia} className="text-center text-[11px] font-medium text-slate-400 bg-slate-50 rounded-md py-1.5">
            {dia}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {dias.map((dia) => {
          const chave = iso(dia);
          const outroMes = dia.getMonth() !== cursor.mes;
          const ativo = chave === selecionado;
          const ehHoje = chave === hoje;
          const temConsulta = (contagens[chave] || 0) > 0;

          return (
            <button
              key={chave}
              type="button"
              onClick={() => onChange(chave)}
              className="flex flex-col items-center justify-center h-12 rounded-xl hover:bg-teal-50 transition-colors"
            >
              <span
                className={`w-8 h-8 flex items-center justify-center rounded-full text-sm transition-colors ${
                  ativo
                    ? "bg-teal-600 text-white font-semibold"
                    : outroMes
                    ? "text-slate-300"
                    : "text-slate-700"
                }`}
              >
                {dia.getDate()}
              </span>
              {ehHoje ? (
                <span
                  className={`text-[9px] leading-none mt-0.5 ${
                    ativo ? "text-teal-700 font-semibold" : "text-teal-600"
                  }`}
                >
                  Hoje
                </span>
              ) : (
                <span className="h-1.5 flex items-center">
                  {temConsulta && (
                    <span className={`w-1.5 h-1.5 rounded-full ${ativo ? "bg-white" : "bg-teal-500"}`} />
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}