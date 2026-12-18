import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { CheckCircle, XCircle, Clock, Home, Loader2, Video } from "lucide-react";

const CONFIG = {
  sucesso: {
    icon: CheckCircle,
    color: "text-emerald-600",
    bg: "bg-emerald-100",
    title: "Pagamento aprovado!",
    msg: "Seu pagamento foi confirmado. Sua consulta está garantida. Você receberá a confirmação e o comprovante pelo WhatsApp.",
  },
  falha: {
    icon: XCircle,
    color: "text-rose-600",
    bg: "bg-rose-100",
    title: "Pagamento não aprovado",
    msg: "O pagamento não foi concluído. Você pode tentar novamente ou entrar em contato com a clínica.",
  },
  pendente: {
    icon: Clock,
    color: "text-amber-600",
    bg: "bg-amber-100",
    title: "Pagamento pendente",
    msg: "Seu pagamento está sendo processado. Assim que for confirmado, sua consulta será atualizada automaticamente.",
  },
};

function resolveStatus(consulta) {
  if (!consulta) return null;
  if (consulta.status === "PAGA" || consulta.status === "CONCLUIDA") return "sucesso";
  if (consulta.status === "CANCELADA" || consulta.status === "RECUSADA") return "falha";
  return "pendente";
}

export default function PaymentReturn({ status }) {
  const [consulta, setConsulta] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const consultaId = new URLSearchParams(window.location.search).get("external_reference");
    if (!consultaId) {
      setLoading(false);
      return undefined;
    }
    let cancelled = false;

    const load = async (attempt) => {
      const found = await base44.entities.Consulta.get(consultaId).catch(() => null);
      if (cancelled) return;
      setConsulta(found);
      const aguardandoLink = found && found.modalidade === "online" && !found.meet_link;
      if (found && (found.status === "AGUARDANDO_PAGAMENTO" || aguardandoLink) && attempt < 6) {
        setTimeout(() => load(attempt + 1), 2500);
        return;
      }
      setLoading(false);
    };

    load(0);

    return () => {
      cancelled = true;
    };
  }, []);

  const result = CONFIG[resolveStatus(consulta) || status] || CONFIG.pendente;
  const Icon = result.icon;

  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center">
      <div className={`w-16 h-16 rounded-full ${result.bg} flex items-center justify-center mx-auto mb-4`}>
        {loading ? (
          <Loader2 className="w-8 h-8 text-slate-400 animate-spin" />
        ) : (
          <Icon className={`w-8 h-8 ${result.color}`} />
        )}
      </div>
      <h1 className="font-display text-xl font-bold text-slate-800">{result.title}</h1>
      <p className="text-sm text-slate-500 mt-2 leading-relaxed">{result.msg}</p>

      {consulta ? (
        <div className="mt-5 rounded-2xl border border-slate-100 bg-white p-4 text-left text-sm text-slate-600 space-y-1.5">
          <p className="font-semibold text-slate-800">{consulta.tipo_consulta}</p>
          <p>
            {new Date(consulta.data + "T00:00").toLocaleDateString("pt-BR")} às {consulta.horario}
          </p>
          <p>Valor: R$ {Number(consulta.valor || 0).toFixed(2)}</p>
          {consulta.meet_link ? (
            <a
              href={consulta.meet_link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 pt-1 font-medium text-emerald-600 hover:underline"
            >
              <Video className="w-4 h-4" /> Entrar na videochamada
            </a>
          ) : null}
        </div>
      ) : null}

      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-2 bg-emerald-500 text-white font-medium px-6 py-3 rounded-xl shadow-md hover:bg-emerald-600 transition-all"
      >
        <Home className="w-4 h-4" /> Voltar ao início
      </Link>
    </div>
  );
}