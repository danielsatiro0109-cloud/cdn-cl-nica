import React from "react";
import { Link } from "react-router-dom";
import { CheckCircle, XCircle, Clock, Home } from "lucide-react";

export default function PaymentReturn({ status }) {
  const config = {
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
      msg: "Ocorreu um problema com o pagamento. Tente novamente ou entre em contato com a clínica.",
    },
    pendente: {
      icon: Clock,
      color: "text-amber-600",
      bg: "bg-amber-100",
      title: "Pagamento pendente",
      msg: "Seu pagamento está sendo processado. Assim que for confirmado, você receberá a confirmação.",
    },
  };

  const c = config[status] || config.pendente;
  const Icon = c.icon;

  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center">
      <div className={`w-16 h-16 rounded-full ${c.bg} flex items-center justify-center mx-auto mb-4`}>
        <Icon className={`w-8 h-8 ${c.color}`} />
      </div>
      <h1 className="font-display text-xl font-bold text-slate-800">{c.title}</h1>
      <p className="text-sm text-slate-500 mt-2 leading-relaxed">{c.msg}</p>
      <Link to="/" className="mt-6 inline-flex items-center gap-2 bg-emerald-500 text-white font-medium px-6 py-3 rounded-xl shadow-md hover:bg-emerald-600 transition-all">
        <Home className="w-4 h-4" /> Voltar ao início
      </Link>
    </div>
  );
}