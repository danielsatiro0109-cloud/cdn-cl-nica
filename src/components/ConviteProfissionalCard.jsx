import React, { useState } from "react";
import { Copy, Check, MessageCircle, Link2 } from "lucide-react";
import { LINK_CADASTRO_PROFISSIONAL } from "@/lib/appLinks";

export default function ConviteProfissionalCard() {
  const [copiado, setCopiado] = useState(false);
  const link = LINK_CADASTRO_PROFISSIONAL;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${encodeURIComponent(link)}`;

  const copiar = async () => {
    await navigator.clipboard.writeText(link);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
      <div className="flex items-center gap-2 mb-1">
        <Link2 className="w-4 h-4 text-emerald-600" />
        <h2 className="font-display text-sm font-bold text-slate-800">Link e QR Code de cadastro</h2>
      </div>
      <p className="text-xs text-slate-500 mb-4">
        Compartilhe com o profissional para ele mesmo preencher o cadastro.
      </p>

      <div className="flex flex-col sm:flex-row items-center gap-4">
        <img src={qrUrl} alt="QR Code de cadastro de profissional" className="w-32 h-32 rounded-xl border border-slate-100" />
        <div className="flex-1 w-full">
          <p className="text-[11px] text-slate-400 mb-1">Link de cadastro</p>
          <div className="bg-slate-50 rounded-xl px-3 py-2.5 text-xs text-slate-700 break-all mb-3">{link}</div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={copiar}
              className="flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-all"
            >
              {copiado ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copiado ? "Copiado!" : "Copiar link"}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`Olá! Cadastre seu perfil de profissional na PROCLÍNICA VIRTUAL: ${link}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg bg-[#25D366]/10 text-[#1a9c50] hover:bg-[#25D366]/20 transition-all"
            >
              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}