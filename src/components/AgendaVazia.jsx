import React from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";

export default function AgendaVazia({ showNewConsultation = true }) {
  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm px-6 py-12 text-center">
      <svg
        width="112"
        height="112"
        viewBox="0 0 120 120"
        fill="none"
        className="mx-auto mb-5"
        aria-hidden="true"
      >
        <rect x="26" y="22" width="68" height="82" rx="10" fill="#f1f5f9" />
        <rect x="30" y="26" width="60" height="74" rx="8" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
        <rect x="46" y="16" width="28" height="12" rx="5" fill="#99f6e4" />
        <rect x="40" y="40" width="40" height="6" rx="3" fill="#ccfbf1" />
        <rect x="40" y="54" width="10" height="8" rx="2" fill="#a7f3d0" />
        <rect x="55" y="54" width="10" height="8" rx="2" fill="#e2e8f0" />
        <rect x="70" y="54" width="10" height="8" rx="2" fill="#e2e8f0" />
        <rect x="40" y="67" width="10" height="8" rx="2" fill="#e2e8f0" />
        <rect x="55" y="67" width="10" height="8" rx="2" fill="#e2e8f0" />
        <rect x="70" y="67" width="10" height="8" rx="2" fill="#e2e8f0" />
        <rect x="40" y="81" width="26" height="6" rx="3" fill="#f1f5f9" />
        <circle cx="88" cy="88" r="16" fill="#0d9488" />
        <path
          d="M81 88.5l5 5 9-10"
          stroke="#ffffff"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <h3 className="font-display text-base font-bold text-slate-800">
        Nenhuma consulta agendada para esta data
      </h3>
      <p className="text-sm text-slate-500 mt-1.5 max-w-sm mx-auto">
        Aproveite para organizar prontuários ou atualizar a agenda.
      </p>
      {showNewConsultation && (
        <Link
          to="/agendar"
          className="mt-5 inline-flex items-center justify-center gap-1.5 bg-teal-600 text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-teal-700 transition-colors"
        >
          <Plus className="w-4 h-4" /> Nova Consulta
        </Link>
      )}
    </div>
  );
}