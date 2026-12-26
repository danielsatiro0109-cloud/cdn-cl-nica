import React, { useState } from "react";
import { QrCode, Calendar, Clock, User, Stethoscope, Copy, Check, MessageCircle } from "lucide-react";
import QrCodeImage from "@/components/QrCodeImage";
import { APP_BASE_URL } from "@/lib/appLinks";
import { textoConfirmacao, linkWhatsApp } from "@/lib/mensagensWhatsApp";

export default function ComprovanteCard({ comprovante, consulta }) {
  const [copiado, setCopiado] = useState(false);

  if (!comprovante) return null;

  const urlValidacao = `${APP_BASE_URL}/validar/${comprovante.codigo_unico}`;
  const mensagem = consulta ? textoConfirmacao(consulta, comprovante.codigo_unico) : "";

  const copiar = async () => {
    await navigator.clipboard.writeText(mensagem);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  const abrirWhatsApp = () => {
    const url = linkWhatsApp(consulta?.paciente_telefone, mensagem);
    if (url) window.open(url, "_blank", "noopener,noreferrer");
  };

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

        {consulta && (
          <div className="flex flex-wrap gap-2 mt-4 w-full">
            <button
              onClick={copiar}
              className="flex items-center gap-1.5 text-xs bg-slate-100 text-slate-700 px-3 py-1.5 rounded-lg font-medium hover:bg-slate-200 transition-all"
            >
              {copiado ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copiado ? "Copiada" : "Copiar confirmação"}
            </button>
            {consulta?.paciente_telefone && (
              <button
                onClick={abrirWhatsApp}
                className="flex items-center gap-1.5 text-xs bg-[#25D366]/10 text-[#1a9c50] px-3 py-1.5 rounded-lg font-medium hover:bg-[#25D366]/20 transition-all"
              >
                <MessageCircle className="w-3 h-3" /> Abrir no WhatsApp
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}