import React from "react";
import { Mail, Loader2, UserPlus } from "lucide-react";

const roleLabel = { profissional: "Profissional", paciente: "Paciente" };
const roleColor = { profissional: "bg-blue-100 text-blue-700", paciente: "bg-slate-100 text-slate-600" };

export default function CadastrosPendentes({ cadastros, convidados, convidando, onConvidar }) {
  if (!cadastros.length) return null;

  return (
    <div className="mb-6">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-1">
        <Mail className="w-4 h-4 text-emerald-500" /> Cadastros pelos links ({cadastros.length})
      </h2>
      <p className="text-xs text-slate-500 mb-3">
        Pessoas que se cadastraram pelo link e ainda não criaram acesso ao app.
      </p>
      <div className="space-y-2">
        {cadastros.map((c) => {
          const enviado = convidados.includes(c.email);
          return (
            <div
              key={`${c.role}-${c.id}`}
              className="bg-white rounded-xl border border-slate-100 p-4 shadow-sm flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-800 truncate">{c.nome}</p>
                <p className="text-xs text-slate-400 truncate">{c.email}</p>
                <span className={`inline-block mt-1 text-[10px] font-medium px-2 py-0.5 rounded-full ${roleColor[c.role]}`}>
                  {roleLabel[c.role]}
                </span>
              </div>
              <button
                onClick={() => onConvidar(c.email, c.role)}
                disabled={convidando === c.email}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-all disabled:opacity-50 flex-shrink-0"
              >
                {convidando === c.email ? <Loader2 className="w-3 h-3 animate-spin" /> : <UserPlus className="w-3 h-3" />}
                {enviado ? "Reenviar convite" : "Enviar convite"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}