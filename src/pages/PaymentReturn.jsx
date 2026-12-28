import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { CheckCircle, XCircle, Clock, Home, Loader2, Video, RefreshCw } from "lucide-react";

const CONFIG = {
  sucesso: {
    icon: CheckCircle,
    color: "text-emerald-600",
    bg: "bg-emerald-100",
    title: "Pagamento aprovado!",
    msg: "Pagamento confirmado. Sua consulta está garantida. Confira os dados abaixo.",
  },
  falha: {
    icon: XCircle,
    color: "text-rose-600",
    bg: "bg-rose-100",
    title: "Pagamento não aprovado",
    msg: "O Mercado Pago não confirmou a aprovação. Você pode tentar novamente ou entrar em contato com a clínica.",
  },
  pendente: {
    icon: Clock,
    color: "text-amber-600",
    bg: "bg-amber-100",
    title: "Aguardando confirmação do pagamento",
    msg: "Estamos consultando o Mercado Pago. Esta tela será atualizada assim que a aprovação for identificada.",
  },
};

export default function PaymentReturn({ status }) {
  const [consulta, setConsulta] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState(status === "falha" ? "falha" : "pendente");
  const [loading, setLoading] = useState(true);
  const [emailEnviado, setEmailEnviado] = useState(false);
  const [tentativas, setTentativas] = useState(0);
  const consultaId = new URLSearchParams(window.location.search).get("external_reference");

  const verificar = useCallback(async (automatico = true) => {
    if (!consultaId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    let resultadoFinal = null;
    const maxTentativas = automatico ? 12 : 1;
    for (let tentativa = 0; tentativa < maxTentativas; tentativa += 1) {
      try {
        const resposta = await base44.functions.invoke("verificarPagamentoRetorno", { consulta_id: consultaId });
        const dados = resposta?.data || {};
        resultadoFinal = dados;
        setEmailEnviado(Boolean(dados.email_enviado));
        if (dados.consulta) setConsulta(dados.consulta);
        setPaymentStatus(dados.status || "pendente");
        setTentativas(tentativa + 1);
        if (dados.status === "aprovado" || dados.status === "falha") break;
      } catch {
        setPaymentStatus("pendente");
      }
      if (tentativa < maxTentativas - 1) {
        await new Promise((resolve) => setTimeout(resolve, 2500));
      }
    }
    if (resultadoFinal?.status === "aprovado") setPaymentStatus("aprovado");
    setLoading(false);
  }, [consultaId]);

  useEffect(() => {
    let ativo = true;
    const iniciar = async () => {
      if (!ativo) return;
      await verificar(true);
    };
    iniciar();
    return () => { ativo = false; };
  }, [verificar]);

  const result = paymentStatus === "aprovado" ? CONFIG.sucesso
    : paymentStatus === "falha" ? CONFIG.falha : CONFIG.pendente;
  const Icon = result.icon;

  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center">
      <div className={`w-16 h-16 rounded-full ${result.bg} flex items-center justify-center mx-auto mb-4`}>
        {loading ? <Loader2 className="w-8 h-8 text-slate-400 animate-spin" /> : <Icon className={`w-8 h-8 ${result.color}`} />}
      </div>
      <h1 className="font-display text-xl font-bold text-slate-800">{loading ? "Verificando pagamento..." : result.title}</h1>
      <p className="text-sm text-slate-500 mt-2 leading-relaxed">{result.msg}</p>

      {paymentStatus === "aprovado" && <p className="mt-3 text-sm text-emerald-700">{emailEnviado ? "O comprovante foi enviado para o e-mail cadastrado. Verifique também o spam." : "O envio do comprovante por e-mail ainda não foi confirmado. Consulte novamente ou entre em contato com a clínica."}</p>}

      {consulta && (
        <div className="mt-5 rounded-2xl border border-slate-100 bg-white p-4 text-left text-sm text-slate-600 space-y-1.5">
          <p className="font-semibold text-slate-800">{consulta.tipo_consulta}</p>
          <p>{consulta.data ? new Date(consulta.data + "T00:00").toLocaleDateString("pt-BR") : "Data a confirmar"} às {consulta.horario}</p>
          <p>Valor: R$ {Number(consulta.valor || 0).toFixed(2)}</p>
          {paymentStatus === "aprovado" && consulta.codigo_comprovante && <p className="pt-1 font-medium text-emerald-700">Comprovante: {consulta.codigo_comprovante}</p>}
          {paymentStatus === "aprovado" && consulta.meet_link && (
            <a href={consulta.meet_link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 pt-2 font-medium text-emerald-600 hover:underline">
              <Video className="w-4 h-4" /> Entrar na videochamada
            </a>
          )}
        </div>
      )}

      {!loading && paymentStatus !== "aprovado" && (
        <div className="mt-4">
          <p className="text-xs text-slate-400 mb-3">
            {tentativas >= 12 ? "Ainda não recebemos a confirmação. Se o pagamento já foi aprovado no banco, tente consultar novamente em instantes." : "A confirmação depende do retorno seguro do Mercado Pago."}
          </p>
          <button onClick={() => verificar(false)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">
            <RefreshCw className="w-4 h-4" /> Consultar novamente
          </button>
        </div>
      )}

      <Link to="/" className="mt-6 inline-flex items-center gap-2 bg-emerald-500 text-white font-medium px-6 py-3 rounded-xl shadow-md hover:bg-emerald-600 transition-all">
        <Home className="w-4 h-4" /> Voltar ao início
      </Link>
    </div>
  );
}