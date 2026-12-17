import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";
import { useUserRole } from "@/hooks/useUserRole";
import { toast } from "@/components/ui/use-toast";
import { AlertCircle, Check, Copy, Loader2, MessageCircle, QrCode } from "lucide-react";
import { linkIndicacaoPaciente } from "@/lib/appLinks";

const gerarCodigo = () => `pcv-${Math.random().toString(36).slice(2, 8)}`;

export default function ConvitePaciente() {
  const { profissionalId } = useUserRole();
  const [profissional, setProfissional] = useState(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    if (!profissionalId) {
      setErro("Sua conta ainda não está vinculada a um cadastro de profissional. Peça ao administrador da clínica para fazer o vínculo.");
      setLoading(false);
      return;
    }
    (async () => {
      try {
        let prof = await base44.entities.Profissional.get(profissionalId);
        if (!prof.codigo_indicacao) {
          prof = await base44.entities.Profissional.update(prof.id, { codigo_indicacao: gerarCodigo() });
        }
        setProfissional(prof);
      } catch (e) {
        setErro("Não foi possível carregar seu link de indicação.");
      } finally {
        setLoading(false);
      }
    })();
  }, [profissionalId]);

  const link = profissional
    ? linkIndicacaoPaciente(profissional.codigo_indicacao)
    : "";
  const qrUrl = link
    ? `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(link)}`
    : "";
  const mensagem = profissional
    ? `Olá! Sou ${profissional.nome_completo}. Crie sua conta no portal da PROCLÍNICA VIRTUAL por este link: ${link}`
    : "";

  const copiar = async () => {
    await navigator.clipboard.writeText(link);
    setCopiado(true);
    toast({ title: "Link copiado", description: "Envie para o paciente por WhatsApp ou e-mail." });
    setTimeout(() => setCopiado(false), 2000);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <h1 className="font-display text-2xl font-bold text-slate-800 mb-1">Convidar paciente</h1>
      <p className="text-sm text-slate-500 mb-5">
        Envie seu link ou QR code. O paciente cria a conta e passa a ver apenas as consultas com você.
      </p>

      {erro ? (
        <div className="flex items-start gap-3 bg-amber-50 border border-amber-100 rounded-2xl p-4">
          <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-amber-700 leading-relaxed">{erro}</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Seu link de indicação</p>
            <p className="text-sm text-emerald-700 break-all bg-emerald-50 rounded-xl px-3 py-2.5 font-medium">
              {link}
            </p>
            <div className="flex flex-col sm:flex-row gap-2 mt-3">
              <button
                onClick={copiar}
                className="flex-1 flex items-center justify-center gap-2 bg-emerald-500 text-white text-sm font-medium py-2.5 rounded-xl hover:bg-emerald-600 transition-all"
              >
                {copiado ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiado ? "Copiado" : "Copiar link"}
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(mensagem)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 flex items-center justify-center gap-2 bg-[#25D366]/10 text-[#1a9c50] text-sm font-medium py-2.5 rounded-xl hover:bg-[#25D366]/20 transition-all"
              >
                <MessageCircle className="w-4 h-4" /> Enviar no WhatsApp
              </a>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm text-center">
            <div className="flex items-center justify-center gap-2 mb-3">
              <QrCode className="w-4 h-4 text-emerald-600" />
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">QR code do convite</p>
            </div>
            <div className="inline-block bg-white p-3 rounded-xl border border-slate-100">
              <Image src={qrUrl} className="w-44 h-44" fittingType="fit" />
            </div>
            <p className="text-xs text-slate-400 mt-3">O paciente aponta a câmera e cria a conta pelo celular.</p>
          </div>
        </div>
      )}
    </div>
  );
}