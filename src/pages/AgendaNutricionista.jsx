import React, { useState, useEffect, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { CalendarDays, Clock, Video, MapPin, Loader2, MessageCircle, Check, Phone, User, QrCode, Ban } from "lucide-react";
import StatusBadge from "@/components/StatusBadge";
import ComprovanteCard from "@/components/ComprovanteCard";
import AgendaCalendarioMensal from "@/components/AgendaCalendarioMensal";
import AgendaVazia from "@/components/AgendaVazia";
import GestaoDisponibilidade from "@/components/GestaoDisponibilidade";
import { useUserRole } from "@/hooks/useUserRole";
import { APP_BASE_URL } from "@/lib/appLinks";

const todayStr = () => new Date().toISOString().split("T")[0];
const formatCurrency = (v) => `R$ ${Number(v || 0).toFixed(2)}`;

export default function AgendaNutricionista() {
  const { canSeePayments, isAdmin } = useUserRole();
  const [data, setData] = useState(todayStr());
  const [contagens, setContagens] = useState({});
  const [mesVisivel, setMesVisivel] = useState(() => {
    const [ano, mes] = todayStr().split("-").map(Number);
    return { ano, mes: mes - 1 };
  });
  const [consultas, setConsultas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);
  const [comprovantes, setComprovantes] = useState({});
  const [showComprovante, setShowComprovante] = useState(null);
  const [mensagensPendentes, setMensagensPendentes] = useState({});

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const list = await base44.entities.Consulta.filter({ data }, "horario");
      setConsultas(list || []);
      const ids = (list || []).map((c) => c.id);
      if (ids.length > 0) {
        const pend = await base44.entities.MensagemWhatsApp
          .filter({ consulta_id: { $in: ids }, status: "pendente" }, { limit: 100 })
          .catch(() => []);
        const lista = Array.isArray(pend) ? pend : (pend?.items || []);
        const mapa = {};
        lista.forEach((m) => { mapa[m.consulta_id] = m; });
        setMensagensPendentes(mapa);
      } else {
        setMensagensPendentes({});
      }
      const pagas = (list || []).filter((c) => c.status === "PAGA");
      if (pagas.length > 0) {
        const comps = await Promise.all(
          pagas.map((c) => base44.entities.ComprovanteConsulta.filter({ consulta_id: c.id }).then((r) => r?.[0]))
        );
        const compMap = {};
        pagas.forEach((c, i) => { if (comps[i]) compMap[c.id] = comps[i]; });
        setComprovantes(compMap);
      }
    } catch (e) {
      setConsultas([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [data]);

  const carregarContagens = useCallback(async (ano, mes) => {
    const pad = (n) => String(n).padStart(2, "0");
    const inicio = `${ano}-${pad(mes + 1)}-01`;
    const fim = `${ano}-${pad(mes + 1)}-${new Date(ano, mes + 1, 0).getDate()}`;
    const res = await base44.entities.Consulta.filter(
      { data: { $gte: inicio, $lte: fim } },
      { sort: "data", limit: 500 }
    );
    const itens = res?.items || res || [];
    const mapa = {};
    itens.forEach((c) => {
      if (c.data) mapa[c.data] = (mapa[c.data] || 0) + 1;
    });
    setContagens(mapa);
  }, []);

  useEffect(() => {
    carregarContagens(mesVisivel.ano, mesVisivel.mes);
  }, [mesVisivel, carregarContagens]);

  const handleMes = useCallback(({ ano, mes }) => {
    setMesVisivel((prev) => (prev.ano === ano && prev.mes === mes ? prev : { ano, mes }));
  }, []);

  useEffect(() => {
    const unsubscribe = base44.entities.Consulta.subscribe(() => {
      load(true);
      carregarContagens(mesVisivel.ano, mesVisivel.mes);
    });
    return unsubscribe;
  }, [data, mesVisivel, carregarContagens]);

  const updateLocal = (id, changes) => {
    setConsultas((prev) => prev.map((c) => (c.id === id ? { ...c, ...changes } : c)));
  };

  const handleMarcarPago = async (c) => {
    setUpdating(c.id);
    try {
      const res = await base44.entities.Pagamento.filter({ consulta_id: c.id }, { limit: 20 });
      const registros = Array.isArray(res) ? res : (res?.items || []);
      if (!registros.some((p) => p.status === "aprovado")) {
        const baixa = { status: "aprovado", metodo: "manual", valor: Number(c.valor || 0) };
        const pendente = registros.find((p) => p.status === "pendente");
        if (pendente) {
          await base44.entities.Pagamento.update(pendente.id, baixa);
        } else {
          await base44.entities.Pagamento.create({
            consulta_id: c.id,
            paciente_nome: c.paciente_nome,
            profissional_id: c.profissional_id,
            profissional_nome: c.profissional_nome,
            external_reference: c.id,
            ...baixa,
          });
        }
      }
      await base44.entities.Consulta.update(c.id, { status: "PAGA" });
      const codigoUnico = `PCV-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      const comp = await base44.entities.ComprovanteConsulta.create({
        consulta_id: c.id,
        codigo_unico: codigoUnico,
        qr_code_url: `${APP_BASE_URL}/validar/${codigoUnico}`,
        paciente_nome: c.paciente_nome,
        profissional_id: c.profissional_id,
        profissional_nome: c.profissional_nome,
        data: c.data,
        horario: c.horario,
      });
      setComprovantes((prev) => ({ ...prev, [c.id]: comp }));
      let meetLink = c.meet_link || null;
      if (!meetLink) {
        const res = await base44.functions
          .invoke("gerarLinkMeetConsulta", { consulta_id: c.id })
          .catch(() => null);
        meetLink = res?.data?.meet_link || null;
      }
      updateLocal(c.id, { status: "PAGA", ...(meetLink ? { meet_link: meetLink } : {}) });
    } catch (e) {
      window.alert("Não foi possível registrar o pagamento. Confira o status da consulta e tente novamente.");
    } finally {
      setUpdating(null);
    }
  };

  const handleConcluir = async (c) => {
    setUpdating(c.id);
    try {
      const pagamentos = await base44.entities.Pagamento
        .filter({ consulta_id: c.id, status: "aprovado" }, { limit: 1 })
        .catch(() => []);
      const aprovado = (Array.isArray(pagamentos) ? pagamentos : (pagamentos?.items || [])).length > 0;
      let observacoes = "";
      if (!aprovado) {
        if (!isAdmin) {
          window.alert("Só é possível concluir consultas com pagamento aprovado.");
          return;
        }
        observacoes = (window.prompt("Informe o motivo para concluir sem pagamento aprovado:") || "").trim();
        if (!observacoes) return;
      }
      await base44.entities.Consulta.update(c.id, {
        status: "CONCLUIDA",
        ...(observacoes ? { observacoes } : {}),
      });
      updateLocal(c.id, { status: "CONCLUIDA" });
    } catch (e) {} finally {
      setUpdating(null);
    }
  };

  const handleCancelar = async (c) => {
    setUpdating(c.id);
    try {
      await base44.entities.Consulta.update(c.id, { status: "CANCELADA" });
      await base44.functions.invoke("removerEventoCalendario", { consulta_id: c.id }).catch(() => null);
      updateLocal(c.id, { status: "CANCELADA" });
    } catch (e) {} finally {
      setUpdating(null);
    }
  };

  const whatsappLink = (c, type) => {
    const phone = (c.paciente_telefone || "").replace(/\D/g, "");
    let msg = "";
    if (type === "pagamento") {
      msg = `Olá ${c.paciente_nome}! Realize o pagamento para garantir sua reserva.\n\n💰 Valor: ${formatCurrency(c.valor)}\n📅 ${new Date(c.data + "T00:00").toLocaleDateString("pt-BR")} às ${c.horario}`;
    } else if (type === "comprovante") {
      const comp = comprovantes[c.id];
      const linkMeet = c.meet_link ? `\n🎥 Link da videochamada: ${c.meet_link}` : "";
      msg = `Olá ${c.paciente_nome}! Sua consulta está CONFIRMADA e PAGA ✅\n\n📅 ${new Date(c.data + "T00:00").toLocaleDateString("pt-BR")} às ${c.horario}\n🩺 ${c.profissional_nome || ""}\n💰 Valor: ${formatCurrency(c.valor)}${linkMeet}\n\nCódigo de identificação: ${comp?.codigo_unico || ""}\nApresente este código na recepção.`;
    }
    return `https://wa.me/55${phone}?text=${encodeURIComponent(msg)}`;
  };

  const dataFormatada = new Date(`${data}T00:00:00`).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const stats = {
    total: consultas.filter((c) => c.status !== "CANCELADA" && c.status !== "RECUSADA").length,
    aguardando: consultas.filter((c) => c.status === "AGUARDANDO_PAGAMENTO").length,
    pagas: consultas.filter((c) => c.status === "PAGA").length,
    concluidas: consultas.filter((c) => c.status === "CONCLUIDA").length,
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <header className="mb-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-teal-600">
            Agenda do Dia
          </p>
          <div className="flex items-center gap-2.5 mt-1">
            <CalendarDays className="w-6 h-6 text-teal-600 flex-shrink-0" />
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-800 capitalize">
              {dataFormatada}
            </h1>
          </div>
          <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-teal-600">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse" />
            Atualização automática
          </p>
        </header>

        <AgendaCalendarioMensal
          value={data}
          onChange={setData}
          contagens={contagens}
          onMonthChange={handleMes}
        />

      <div className="grid grid-cols-4 gap-2 sm:gap-3 mt-6 mb-6">
        {[
          { label: "Total", value: stats.total, color: "text-slate-800" },
          { label: "Aguardando", value: stats.aguardando, color: "text-amber-600" },
          { label: "Pagas", value: stats.pagas, color: "text-teal-600" },
          { label: "Concluídas", value: stats.concluidas, color: "text-blue-600" },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-3 text-center">
            <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-[10px] text-slate-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-emerald-400" /></div>
      ) : consultas.length === 0 ? (
        <AgendaVazia />
      ) : (
        <div className="space-y-3">
          {consultas.map((c) => (
            <div key={c.id} className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="flex items-center gap-1 text-sm font-bold text-emerald-600">
                      <Clock className="w-3.5 h-3.5" /> {c.horario}
                    </span>
                    <span className="text-xs text-slate-400">{c.duracao_minutos || 60} min</span>
                  </div>
                  <h3 className="font-semibold text-slate-800 text-sm flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-400" /> {c.paciente_nome}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">{c.tipo_consulta}</p>
                  <div className="flex items-center gap-3 mt-2 flex-wrap">
                    <span className="flex items-center gap-1 text-xs text-slate-500 capitalize">
                      {c.modalidade === "online" ? <Video className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />}
                      {c.modalidade === "online" ? "Online" : "Presencial"}
                    </span>
                    <span className="text-xs font-medium text-slate-700">{formatCurrency(c.valor)}</span>
                    {c.paciente_telefone && (
                      <span className="flex items-center gap-1 text-xs text-slate-400">
                        <Phone className="w-3 h-3" /> {c.paciente_telefone}
                      </span>
                    )}
                  </div>
                </div>
                <StatusBadge status={c.status} />
              </div>

              {c.motivo_recusa && c.status === "RECUSADA" && (
                <p className="text-xs text-rose-500 mt-2 bg-rose-50 rounded-lg p-2">Motivo: {c.motivo_recusa}</p>
              )}

              <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-slate-50">
                {(c.status === "ACEITA" || c.status === "AGUARDANDO_PAGAMENTO") && (
                  <>
                    {canSeePayments && (
                      <button onClick={() => handleMarcarPago(c)} disabled={updating === c.id} className="flex items-center gap-1.5 text-xs bg-emerald-500 text-white px-3 py-1.5 rounded-lg font-medium hover:bg-emerald-600 transition-all disabled:opacity-50">
                        {updating === c.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />} {c.status === "ACEITA" ? "Marcar pago" : "Confirmar pagamento"}
                      </button>
                    )}
                    <a href={whatsappLink(c, "pagamento")} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs bg-[#25D366]/10 text-[#1a9c50] px-3 py-1.5 rounded-lg font-medium hover:bg-[#25D366]/20 transition-all">
                      <MessageCircle className="w-3 h-3" /> WhatsApp
                    </a>
                  </>
                )}
                {c.status === "PAGA" && (
                  <>
                    <button onClick={() => setShowComprovante(showComprovante === c.id ? null : c.id)} className="flex items-center gap-1.5 text-xs bg-slate-100 text-slate-700 px-3 py-1.5 rounded-lg font-medium hover:bg-slate-200 transition-all">
                      <QrCode className="w-3 h-3" /> {showComprovante === c.id ? "Ocultar" : "Comprovante"}
                    </button>
                    {c.meet_link && (
                      <a href={c.meet_link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs bg-teal-50 text-teal-700 px-3 py-1.5 rounded-lg font-medium hover:bg-teal-100 transition-all">
                        <Video className="w-3 h-3" /> Videochamada
                      </a>
                    )}
                    <a href={mensagensPendentes[c.id]?.link_manual || whatsappLink(c, "comprovante")} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs bg-[#25D366]/10 text-[#1a9c50] px-3 py-1.5 rounded-lg font-medium hover:bg-[#25D366]/20 transition-all">
                      <MessageCircle className="w-3 h-3" /> Enviar
                    </a>
                    <button onClick={() => handleConcluir(c)} disabled={updating === c.id} className="flex items-center gap-1.5 text-xs bg-slate-100 text-slate-600 px-3 py-1.5 rounded-lg font-medium hover:bg-slate-200 transition-all disabled:opacity-50">
                      <Check className="w-3 h-3" /> Concluir
                    </button>
                  </>
                )}
                {(c.status === "AGUARDANDO_PAGAMENTO" || c.status === "ACEITA" || c.status === "PAGA") && (
                  <button onClick={() => handleCancelar(c)} disabled={updating === c.id} className="flex items-center gap-1.5 text-xs bg-rose-50 text-rose-600 px-3 py-1.5 rounded-lg font-medium hover:bg-rose-100 transition-all disabled:opacity-50 ml-auto">
                    <Ban className="w-3 h-3" /> Cancelar
                  </button>
                )}
              </div>

              {c.status === "PAGA" && showComprovante === c.id && comprovantes[c.id] && (
                <div className="mt-3">
                  <ComprovanteCard comprovante={comprovantes[c.id]} consulta={c} />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {isAdmin && (
        <div className="mt-6">
          <GestaoDisponibilidade />
        </div>
      )}
      </div>
    </div>
  );
}