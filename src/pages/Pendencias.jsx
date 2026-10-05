import React from "react";
import { AlertCircle, CreditCard, MessageCircle, Clock } from "lucide-react";

const pendencias = [
  { icon: CreditCard, title: "Pagamento automático via Mercado Pago", desc: "As funções de backend (criar cobrança e webhook) exigem plano Builder+. Hoje o profissional marca o pagamento manualmente na agenda." },
  { icon: MessageCircle, title: "Notificações WhatsApp automáticas", desc: "O envio automático para paciente e profissional exige conector WhatsApp (Builder+). Atualmente os links são gerados para envio manual." },
  { icon: Clock, title: "Lembretes automáticos (24h e 1h antes)", desc: "Tarefas agendadas exigem plano Builder+." },
];

export default function Pendencias() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex items-center gap-2 mb-5">
        <AlertCircle className="w-5 h-5 text-amber-500" />
        <h1 className="font-display text-2xl font-bold text-slate-800">Pendências</h1>
      </div>
      <p className="text-sm text-slate-500 mb-6">Funcionalidades que exigem plano Builder+ para ativação.</p>
      <div className="space-y-3">
        {pendencias.map((p, i) => {
          const Icon = p.icon;
          return (
            <div key={i} className="flex items-start gap-3 bg-amber-50/50 rounded-2xl border border-amber-100 p-4">
              <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0">
                <Icon className="w-4 h-4 text-amber-600" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-800 text-sm">{p.title}</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{p.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}