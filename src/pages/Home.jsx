import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";
import { HeartPulse, CalendarPlus, Apple, Stethoscope, AlertCircle, Clock, MessageCircle, CreditCard } from "lucide-react";

export default function Home() {
  const [profissionais, setProfissionais] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    base44.entities.Profissional.filter({ ativo: true })
      .then(setProfissionais)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const steps = [
    { icon: CalendarPlus, title: "Agende sua consulta", desc: "Escolha o profissional, serviço, data e horário disponível." },
    { icon: HeartPulse, title: "Receba sua confirmação", desc: "Pagamento e link da consulta online enviados pelo WhatsApp." },
    { icon: Apple, title: "Comece sua evolução", desc: "Atendimento presencial ou online com profissional especialista." },
  ];

  const pendencias = [
    { icon: CreditCard, title: "Pagamento automático via Mercado Pago", desc: "As funções de backend (criar cobrança e webhook) exigem plano Builder+. Hoje o profissional marca o pagamento manualmente na agenda." },
    { icon: MessageCircle, title: "Notificações WhatsApp automáticas", desc: "O envio automático para paciente e profissional exige conector WhatsApp (Builder+). Atualmente os links são gerados para envio manual." },
    { icon: Clock, title: "Lembretes automáticos (24h e 1h antes)", desc: "Tarefas agendadas exigem plano Builder+." },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500 via-teal-500 to-emerald-600 px-6 sm:px-10 py-10 sm:py-16 shadow-xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full -ml-24 -mb-24" />
        <div className="relative">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
              <HeartPulse className="w-5 h-5 text-white" />
            </div>
            <span className="text-white/90 font-display font-bold tracking-wide">PROCLÍNICA VIRTUAL</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight max-w-lg">
            Sua jornada de saúde começa aqui
          </h1>
          <p className="text-white/80 mt-3 max-w-md leading-relaxed">
            Clínica multiprofissional com atendimento humanizado. Agende online, pague com Pix ou cartão e faça sua consulta presencial ou por videochamada.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 mt-6">
            <Link to="/agendar" className="inline-flex items-center justify-center gap-2 bg-white text-emerald-600 font-semibold px-6 py-3 rounded-xl shadow-lg hover:shadow-xl hover:scale-105 transition-all">
              <CalendarPlus className="w-5 h-5" /> Agendar consulta
            </Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mt-10">
        <h2 className="font-display text-xl font-bold text-slate-800 mb-5">Como funciona</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {steps.map((s, i) => {
            const Icon = s.icon;
            return (
              <div key={i} className="relative bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center mb-3">
                  <Icon className="w-5 h-5 text-emerald-600" />
                </div>
                <h3 className="font-semibold text-slate-800 text-sm">{s.title}</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{s.desc}</p>
                <span className="absolute top-4 right-4 text-3xl font-bold text-emerald-50">{i + 1}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Team */}
      <section className="mt-10">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-xl font-bold text-slate-800">Nossa equipe</h2>
          <Link to="/profissionais" className="text-sm text-emerald-600 font-medium hover:underline">
            Ver todos
          </Link>
        </div>
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="w-6 h-6 border-4 border-slate-200 border-t-emerald-500 rounded-full animate-spin" />
          </div>
        ) : profissionais.length === 0 ? (
          <div className="text-center py-8 bg-white rounded-2xl border border-slate-100">
            <Stethoscope className="w-8 h-8 text-slate-200 mx-auto mb-2" />
            <p className="text-sm text-slate-400">Nenhum profissional cadastrado.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {profissionais.slice(0, 6).map((p) => (
              <div key={p.id} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm text-center">
                <div className="w-16 h-16 rounded-full overflow-hidden bg-slate-100 mx-auto mb-3">
                  {p.foto_url ? (
                    <Image src={p.foto_url} className="w-full h-full" fittingType="fill" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Stethoscope className="w-7 h-7 text-slate-300" />
                    </div>
                  )}
                </div>
                <h3 className="font-semibold text-slate-800 text-sm leading-tight">{p.nome_completo}</h3>
                <p className="text-xs text-emerald-600 mt-0.5 capitalize">{p.especialidade || "Geral"}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Pendências */}
      <section className="mt-10">
        <div className="flex items-center gap-2 mb-5">
          <AlertCircle className="w-5 h-5 text-amber-500" />
          <h2 className="font-display text-xl font-bold text-slate-800">Pendências</h2>
        </div>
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
      </section>
    </div>
  );
}