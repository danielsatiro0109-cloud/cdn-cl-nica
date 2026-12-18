import React from "react";
import { QrCode, Calendar, Clock, User, Stethoscope } from "lucide-react";
import QrCodeImage from "@/components/QrCodeImage";
import { APP_BASE_URL } from "@/lib/appLinks";

export default function ComprovanteCard({ comprovante, consulta }) {
  if (!comprovante) return null;

  const urlValidacao = `${APP_BASE_URL}/validar/${comprovante.codigo_unico}`;

  return (
    <div className="bg-white rounded-2xl border border-emerald-100 p-5 shadow-sm">
      <div className="flex items-center gap-2 text-emerald-600 font-semibold mb-3">
        <QrCode className="w-4 h-4" /> Comprovante de Consulta
      </div>
      <div className="flex flex-col items-center text-center">
        <div className="p-2 bg-white rounded-xl border border-slate-100 shadow-sm mb-3">
          <QrCodeImage value={urlValidacao} className="w-36 h-36 rounded-lg" alt="QR Code de validação" />
        </div>
        <p className="text-xs text-slate-400 mb-1">Código de identificação</p>
        <p className="text-sm font-bold text-slate-800 tracking-wider mb-3">{comprovante.codigo_unico}</p>
        {consulta && (
          <div className="w-full space-y-1.5 text-xs text-slate-500 border-t border-slate-50 pt-3">
            <div className="flex justify-between">
              <span className="flex items-center gap-1"><User className="w-3 h-3" /> Paciente</span>
              <span className="font-medium text-slate-700">{consulta.paciente_nome}</span>
            </div>
            {consulta.profissional_nome && (
              <div className="flex justify-between">
                <span className="flex items-center gap-1"><Stethoscope className="w-3 h-3" /> Profissional</span>
                <span className="font-medium text-slate-700">{consulta.profissional_nome}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> Data</span>
              <span className="font-medium text-slate-700">{new Date(consulta.data + "T00:00").toLocaleDateString("pt-BR")}</span>
            </div>
            <div className="flex justify-between">
              <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> Horário</span>
              <span className="font-medium text-slate-700">{consulta.horario}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}