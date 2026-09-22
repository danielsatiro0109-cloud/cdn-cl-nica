import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Leaf, CalendarPlus, MessageCircle, Clock, Video, MapPin, ArrowRight, Sparkles, HeartPulse, Apple } from "lucide-react";
import ServicoCard from "@/components/ServicoCard";

export default function Home() {
  const [servicos, setServicos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    base44.entities.Servico.filter({ ativo: true })
      .then(setServicos)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const steps = [
    { icon: CalendarPlus, title: "Agende sua consulta", desc: "Escolha o serviço, data e horário disponível em segundos." },
    { icon: HeartPulse, title: "Receba sua confirmação", desc: "Pagamento e link da consulta online enviados pelo WhatsApp." },
    { icon: Apple, title: "Comece sua evolução", desc: "Atendimento presencial ou online com nutricionista especialista." },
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
              <Leaf className="w-5 h-5 text-white" />
            </div>
            <span className="text-white/90 font-display font-bold tracking-wide">NUTRICLIN</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight max-w-lg">
            Sua jornada de saúde começa aqui
          </h1>
          <p className="text-white/80 mt-3 max-w-md leading-relaxed">
            Clínica de nutrição com atendimento humanizado. Agende online, pague com Pix ou cartão e faça sua consulta presencial ou por videochamada.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 mt-6">
            <Link to="/agendar" className="inline-flex items-center justify-center gap-2 bg-white text-emerald-600 font-semibold px-6 py-3 rounded-xl shadow-lg hover:shadow-xl hover:scale-105 transition-all">
              <CalendarPlus className="w-4.5 h-4.5" /> Agendar consulta
            </Link>
            <Link to="/atendimento" className="inline-flex items-center justify-center gap-2 bg-white/15 backdrop-blur-sm text-white font-medium px-6 py-3 rounded-xl border border-white/20 hover:bg-white/25 transition-all">
              <MessageCircle className="w-4.5 h-4.5" /> Falar com o assistente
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

      {/* Services */}
      <section className="mt-10">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-xl font-bold text-slate-800">Nossos serviços</h2>
          <Link to="/agendar" className="text-sm text-emerald-600 font-medium flex items-center gap-1 hover:gap-2 transition-all">
            Agendar <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 rounded-2xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {servicos.map((s) => (
              <ServicoCard key={s.id} servico={s} onClick={() => {}} selected={false} />
            ))}
          </div>
        )}
      </section>

      {/* CTA */}
      <section className="mt-10 rounded-2xl bg-slate-50 border border-slate-100 p-6 text-center">
        <Sparkles className="w-8 h-8 text-emerald-500 mx-auto mb-3" />
        <h2 className="font-display text-lg font-bold text-slate-800">Tire suas dúvidas com nosso assistente</h2>
        <p className="text-sm text-slate-500 mt-1 mb-4 max-w-md mx-auto">
          Horários de funcionamento, como funciona a primeira consulta, formas de pagamento e muito mais.
        </p>
        <Link to="/atendimento" className="inline-flex items-center gap-2 bg-emerald-500 text-white font-medium px-5 py-2.5 rounded-xl shadow-md hover:bg-emerald-600 transition-all">
          <MessageCircle className="w-4 h-4" /> Iniciar conversa
        </Link>
      </section>
    </div>
  );
}