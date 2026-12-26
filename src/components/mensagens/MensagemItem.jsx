import React, { useState } from "react";
import { Copy, Check, MessageCircle, Send, Loader2 } from "lucide-react";
import { linkWhatsApp, formatarData, formatarValor } from "@/lib/mensagensWhatsApp";

export default function MensagemItem({ consulta, texto, gerarTexto, onMarcarEnviada }) {
  const [copiado, setCopiado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  const executar = async (acao) => {
    setOcupado(true);
    setErro("");
    try {
      const final = (await gerarTexto?.()) || texto;
      if (acao === "copiar") {
        await navigator.clipboard.writeText(final);
        setCopiado(true);
        setTimeout(() => setCopiado(false), 2000);
      } else {
        const url = linkWhatsApp(consulta.paciente_telefone, final);
        if (!url) {
          setErro("Paciente sem telefone cadastrado.");
          return;
        }
        window.open(url, "_blank", "noopener,noreferrer");
      }
    } catch (e) {
      setErro("Não foi possível preparar a mensagem agora.");
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-800 truncate">{consulta.paciente_nome}</p>
          <p className="text-xs text-slate-400">{consulta.paciente_telefone || "sem telefone"}</p>
        </div>
        <span className="text-xs font-medium text-slate-700 flex-shrink-0">{formatarValor(consulta.valor)}</span>
      </div>

      <div className="mt-2 text-[11px] text-slate-500 space-y-0.5">
        <p>🩺 {consulta.profissional_nome || "-"}</p>
        <p>📅 {formatarData(consulta.data)} às {consulta.horario}</p>
      </div>

      <p className="mt-3 text-xs text-slate-500 bg-slate-50 rounded-xl p-3 whitespace-pre-line max-h-28 overflow-hidden">
        {texto}
      </p>

      {erro && <p className="text-[11px] text-rose-500 mt-2">{erro}</p>}

      <div className="flex flex-wrap gap-2 mt-3">
        <button
          onClick={() => executar("copiar")}
          disabled={ocupado}
          className="flex items-center gap-1.5 text-xs bg-slate-100 text-slate-700 px-3 py-1.5 rounded-lg font-medium hover:bg-slate-200 transition-all disabled:opacity-50"
        >
          {ocupado ? <Loader2 className="w-3 h-3 animate-spin" /> : copiado ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          {copiado ? "Copiada" : "Copiar mensagem"}
        </button>
        <button
          onClick={() => executar("abrir")}
          disabled={ocupado}
          className="flex items-center gap-1.5 text-xs bg-[#25D366]/10 text-[#1a9c50] px-3 py-1.5 rounded-lg font-medium hover:bg-[#25D366]/20 transition-all disabled:opacity-50"
        >
          <MessageCircle className="w-3 h-3" /> Abrir no WhatsApp
        </button>
        <button
          onClick={() => onMarcarEnviada(consulta)}
          className="flex items-center gap-1.5 text-xs bg-emerald-50 text-emerald-600 px-3 py-1.5 rounded-lg font-medium hover:bg-emerald-100 transition-all ml-auto"
        >
          <Send className="w-3 h-3" /> Marcar como enviada
        </button>
      </div>
    </div>
  );
}