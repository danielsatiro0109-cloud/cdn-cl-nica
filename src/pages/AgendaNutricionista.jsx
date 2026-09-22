import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { CalendarDays, Clock, Video, MapPin, Loader2, MessageCircle, Check, Phone, User } from "lucide-react";
import StatusBadge from "@/components/StatusBadge";

const todayStr = () => new Date().toISOString().split("T")[0];
const formatCurrency = (v) => `R$ ${Number(v || 0).toFixed(2)}`;

export default function AgendaNutricionista() {
  const [data, setData] = useState(todayStr());
  const [agendamentos, setAgendamentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);

  const load = () => {
    setLoading(true);
    base44.entities.Agendamento.filter({ data }, "horario")
      .then(setAgendamentos)
      .catch(() => setAgendamentos([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [data]);

  const updateStatus = async (id, status) => {
    setUpdating(id);
    try {
      await base44.entities.Agendamento.update(id, { status });
      setAgendamentos((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
    } catch (e) {} finally {
      setUpdating(null);
    }
  };

  const whatsappLink = (a, type) => {
    const phone = (a.paciente_telefone || "").replace(/\D/g, "");
    let msg = "";
    if (type === "pagamento") {
      msg = `Olá ${a.paciente_nome}! Sua consulta na NUTRICLIN está aguardando pagamento.\n\n📅 ${new Date(a.data + "T00:00").toLocaleDateString("pt-BR")} às ${a.horario}\n🩺 ${a.tipo_consulta}\n💰 Valor: ${formatCurrency(a.valor)}\n\nEm breve enviaremos o link de pagamento (Pix/cartão).`;
    } else if (type === "confirmacao") {
      const meetInfo = a.meet_link ? `\n💻 Link: ${a.meet_link}` : "\n💻 O link da consulta online será enviado próximo ao horário.";
      msg = `Olá ${a.paciente_nome}! Sua consulta na NUTRICLIN foi CONFIRMADA ✅\n\n📅 ${new Date(a.data + "T00:00").toLocaleDateString("pt-BR")} às ${a.horario}\n🩺 ${a.tipo_consulta}\n${a.modalidade === "online" ? "💻 Consulta online" : "📍 Presencial"}${a.modalidade === "online" ? meetInfo : ""}`;
    }
    return `https://wa.me/55${phone}?text=${encodeURIComponent(msg)}`;
  };

  const stats = {
    total: agendamentos.filter((a) => a.status !== "cancelada").length,
    confirmadas: agendamentos.filter((a) => a.status === "confirmada").length,
    aguardando: agendamentos.filter((a) => a.status === "aguardando_pagamento").length,
    concluidas: agendamentos.filter((a) => a.status === "concluida").length,
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <h1 className="font-display text-2xl font-bold text-slate-800 mb-1">Agenda do dia</h1>
      <p className="text-sm text-slate-500 mb-5">Gerencie consultas e confirme agendamentos.</p>

      <input
        type="date"
        value={data}
        onChange={(e) => setData(e.target.value)}
        className="mb-5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 bg-white"
      />

      {/* Stats */}
      <div className="grid grid-cols-4 gap-2 sm:gap-3 mb-6">
        {[
          { label: "Total", value: stats.total, color: "text-slate-800", bg: "bg-slate-50" },
          { label: "Confirmadas", value: stats.confirmadas, color: "text-emerald-600", bg: "bg-emerald-50" },
          { label: "Aguardando", value: stats.aguardando, color: "text-amber-600", bg: "bg-amber-50" },
          { label: "Concluídas", value: stats.concluidas, color: "text-slate-500", bg: "bg-slate-50" },
        ].map((s, i) => (
          <div key={i} className={`rounded-xl ${s.bg} p-3 text-center`}>
            <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-[10px] text-slate-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Appointments */}
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-emerald-400" /></div>
      ) : agendamentos.length === 0 ? (
        <div className="text-center py-12">
          <CalendarDays className="w-10 h-10 text-slate-200 mx-auto mb-3" />
          <p className="text-sm text-slate-400">Nenhuma consulta agendada para esta data.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {agendamentos.map((a) => (
            <div key={a.id} className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="flex items-center gap-1 text-sm font-bold text-emerald-600">
                      <Clock className="w-3.5 h-3.5" /> {a.horario}
                    </span>
                    <span className="text-xs text-slate-400">{a.duracao_minutos || 60} min</span>
                  </div>
                  <h3 className="font-semibold text-slate-800 text-sm flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-400" /> {a.paciente_nome}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">{a.tipo_consulta}</p>
                  <div className="flex items-center gap-3 mt-2 flex-wrap">
                    <span className="flex items-center gap-1 text-xs text-slate-500 capitalize">
                      {a.modalidade === "online" ? <Video className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />}
                      {a.modalidade === "online" ? "Online" : "Presencial"}
                    </span>
                    <span className="text-xs font-medium text-slate-700">{formatCurrency(a.valor)}</span>
                    {a.paciente_telefone && (
                      <span className="flex items-center gap-1 text-xs text-slate-400">
                        <Phone className="w-3 h-3" /> {a.paciente_telefone}
                      </span>
                    )}
                  </div>
                </div>
                <StatusBadge status={a.status} />
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-slate-50">
                {a.status === "aguardando_pagamento" && (
                  <>
                    <button
                      onClick={() => updateStatus(a.id, "confirmada")}
                      disabled={updating === a.id}
                      className="flex items-center gap-1.5 text-xs bg-emerald-500 text-white px-3 py-1.5 rounded-lg font-medium hover:bg-emerald-600 transition-all disabled:opacity-50"
                    >
                      {updating === a.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                      Marcar pago
                    </button>
                    <a
                      href={whatsappLink(a, "pagamento")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-xs bg-[#25D366]/10 text-[#1a9c50] px-3 py-1.5 rounded-lg font-medium hover:bg-[#25D366]/20 transition-all"
                    >
                      <MessageCircle className="w-3 h-3" /> WhatsApp
                    </a>
                  </>
                )}
                {a.status === "confirmada" && (
                  <>
                    <a
                      href={whatsappLink(a, "confirmacao")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-xs bg-[#25D366]/10 text-[#1a9c50] px-3 py-1.5 rounded-lg font-medium hover:bg-[#25D366]/20 transition-all"
                    >
                      <MessageCircle className="w-3 h-3" /> Enviar confirmação
                    </a>
                    <button
                      onClick={() => updateStatus(a.id, "concluida")}
                      disabled={updating === a.id}
                      className="flex items-center gap-1.5 text-xs bg-slate-100 text-slate-600 px-3 py-1.5 rounded-lg font-medium hover:bg-slate-200 transition-all disabled:opacity-50"
                    >
                      <Check className="w-3 h-3" /> Concluir
                    </button>
                  </>
                )}
                {(a.status === "aguardando_pagamento" || a.status === "confirmada" || a.status === "pago") && (
                  <button
                    onClick={() => updateStatus(a.id, "cancelada")}
                    disabled={updating === a.id}
                    className="flex items-center gap-1.5 text-xs bg-rose-50 text-rose-600 px-3 py-1.5 rounded-lg font-medium hover:bg-rose-100 transition-all disabled:opacity-50 ml-auto"
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}