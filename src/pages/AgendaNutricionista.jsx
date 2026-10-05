import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { CalendarDays, Clock, Video, MapPin, Loader2, MessageCircle, Check, X, Phone, User, QrCode, Ban } from "lucide-react";
import StatusBadge from "@/components/StatusBadge";
import ComprovanteCard from "@/components/ComprovanteCard";

const todayStr = () => new Date().toISOString().split("T")[0];
const formatCurrency = (v) => `R$ ${Number(v || 0).toFixed(2)}`;

export default function AgendaNutricionista() {
  const [data, setData] = useState(todayStr());
  const [consultas, setConsultas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);
  const [recusaId, setRecusaId] = useState(null);
  const [motivoRecusa, setMotivoRecusa] = useState("");
  const [comprovantes, setComprovantes] = useState({});
  const [showComprovante, setShowComprovante] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const list = await base44.entities.Consulta.filter({ data }, "horario");
      setConsultas(list || []);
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

  const updateLocal = (id, changes) => {
    setConsultas((prev) => prev.map((c) => (c.id === id ? { ...c, ...changes } : c)));
  };

  const handleConfirm = async (c) => {
    setUpdating(c.id);
    try {
      await base44.entities.Consulta.update(c.id, { status: "ACEITA" });
      try {
        const result = await base44.functions.invoke("createMercadoPagoPreference", {
          consulta_id: c.id,
          valor: c.valor,
          titulo: c.tipo_consulta,
          quantidade: 1,
          paciente_nome: c.paciente_nome,
        });
        updateLocal(c.id, { status: "AGUARDANDO_PAGAMENTO" });
        const phone = (c.paciente_telefone || "").replace(/\D/g, "");
        const msg = `Olá ${c.paciente_nome}! Sua consulta foi confirmada ✅\n\n📅 ${new Date(c.data + "T00:00").toLocaleDateString("pt-BR")} às ${c.horario}\n🩺 ${c.profissional_nome || ""}\n💰 Valor: ${formatCurrency(c.valor)}\n\nLink de pagamento: ${result.init_point}`;
        window.open(`https://wa.me/55${phone}?text=${encodeURIComponent(msg)}`, "_blank");
      } catch (e) {
        updateLocal(c.id, { status: "ACEITA" });
      }
    } catch (e) {} finally {
      setUpdating(null);
    }
  };

  const handleRecusar = async (c) => {
    if (!motivoRecusa.trim()) return;
    setUpdating(c.id);
    try {
      await base44.entities.Consulta.update(c.id, { status: "RECUSADA", motivo_recusa: motivoRecusa });
      updateLocal(c.id, { status: "RECUSADA", motivo_recusa: motivoRecusa });
      setRecusaId(null);
      setMotivoRecusa("");
    } catch (e) {} finally {
      setUpdating(null);
    }
  };

  const handleMarcarPago = async (c) => {
    setUpdating(c.id);
    try {
      await base44.entities.Consulta.update(c.id, { status: "PAGA" });
      const codigoUnico = `PCV-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      const qrData = encodeURIComponent(JSON.stringify({ codigo: codigoUnico, consulta_id: c.id, paciente: c.paciente_nome }));
      const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${qrData}`;
      const comp = await base44.entities.ComprovanteConsulta.create({
        consulta_id: c.id,
        codigo_unico: codigoUnico,
        qr_code_url: qrCodeUrl,
        paciente_nome: c.paciente_nome,
        profissional_id: c.profissional_id,
        profissional_nome: c.profissional_nome,
        data: c.data,
        horario: c.horario,
      });
      setComprovantes((prev) => ({ ...prev, [c.id]: comp }));
      updateLocal(c.id, { status: "PAGA" });
    } catch (e) {} finally {
      setUpdating(null);
    }
  };

  const handleConcluir = async (c) => {
    setUpdating(c.id);
    try {
      await base44.entities.Consulta.update(c.id, { status: "CONCLUIDA" });
      updateLocal(c.id, { status: "CONCLUIDA" });
    } catch (e) {} finally {
      setUpdating(null);
    }
  };

  const handleCancelar = async (c) => {
    setUpdating(c.id);
    try {
      await base44.entities.Consulta.update(c.id, { status: "CANCELADA" });
      updateLocal(c.id, { status: "CANCELADA" });
    } catch (e) {} finally {
      setUpdating(null);
    }
  };

  const whatsappLink = (c, type) => {
    const phone = (c.paciente_telefone || "").replace(/\D/g, "");
    let msg = "";
    if (type === "pagamento") {
      msg = `Olá ${c.paciente_nome}! Sua consulta está confirmada. Realize o pagamento para garantir sua reserva.\n\n💰 Valor: ${formatCurrency(c.valor)}\n📅 ${new Date(c.data + "T00:00").toLocaleDateString("pt-BR")} às ${c.horario}`;
    } else if (type === "recusa") {
      msg = `Olá ${c.paciente_nome}. Não foi possível confirmar sua consulta para ${new Date(c.data + "T00:00").toLocaleDateString("pt-BR")} às ${c.horario}.\n\nMotivo: ${c.motivo_recusa || "Horário indisponível"}\n\nEntre em contato para reagendar.`;
    } else if (type === "comprovante") {
      const comp = comprovantes[c.id];
      msg = `Olá ${c.paciente_nome}! Sua consulta está CONFIRMADA e PAGA ✅\n\n📅 ${new Date(c.data + "T00:00").toLocaleDateString("pt-BR")} às ${c.horario}\n🩺 ${c.profissional_nome || ""}\n💰 Valor: ${formatCurrency(c.valor)}\n\nCódigo de identificação: ${comp?.codigo_unico || ""}\nApresente este código na recepção.`;
    }
    return `https://wa.me/55${phone}?text=${encodeURIComponent(msg)}`;
  };

  const stats = {
    total: consultas.filter((c) => c.status !== "CANCELADA" && c.status !== "RECUSADA").length,
    solicitadas: consultas.filter((c) => c.status === "SOLICITADA").length,
    aguardando: consultas.filter((c) => c.status === "AGUARDANDO_PAGAMENTO").length,
    pagas: consultas.filter((c) => c.status === "PAGA").length,
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <h1 className="font-display text-2xl font-bold text-slate-800 mb-1">Agenda do dia</h1>
      <p className="text-sm text-slate-500 mb-5">Confirme consultas e gerencie pagamentos.</p>

      <input
        type="date"
        value={data}
        onChange={(e) => setData(e.target.value)}
        className="mb-5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 bg-white"
      />

      <div className="grid grid-cols-4 gap-2 sm:gap-3 mb-6">
        {[
          { label: "Total", value: stats.total, color: "text-slate-800", bg: "bg-slate-50" },
          { label: "Solicitadas", value: stats.solicitadas, color: "text-blue-600", bg: "bg-blue-50" },
          { label: "Aguardando", value: stats.aguardando, color: "text-amber-600", bg: "bg-amber-50" },
          { label: "Pagas", value: stats.pagas, color: "text-emerald-600", bg: "bg-emerald-50" },
        ].map((s, i) => (
          <div key={i} className={`rounded-xl ${s.bg} p-3 text-center`}>
            <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-[10px] text-slate-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-emerald-400" /></div>
      ) : consultas.length === 0 ? (
        <div className="text-center py-12">
          <CalendarDays className="w-10 h-10 text-slate-200 mx-auto mb-3" />
          <p className="text-sm text-slate-400">Nenhuma consulta para esta data.</p>
        </div>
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
                {c.status === "SOLICITADA" && (
                  <>
                    <button onClick={() => handleConfirm(c)} disabled={updating === c.id} className="flex items-center gap-1.5 text-xs bg-emerald-500 text-white px-3 py-1.5 rounded-lg font-medium hover:bg-emerald-600 transition-all disabled:opacity-50">
                      {updating === c.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />} Confirmar
                    </button>
                    {recusaId === c.id ? (
                      <div className="flex items-center gap-1.5 flex-1 min-w-[180px]">
                        <input value={motivoRecusa} onChange={(e) => setMotivoRecusa(e.target.value)} placeholder="Motivo da recusa..." className="flex-1 text-xs border border-slate-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-rose-400" />
                        <button onClick={() => handleRecusar(c)} disabled={!motivoRecusa.trim() || updating === c.id} className="text-xs bg-rose-500 text-white px-2.5 py-1.5 rounded-lg font-medium hover:bg-rose-600 disabled:opacity-50">OK</button>
                        <button onClick={() => { setRecusaId(null); setMotivoRecusa(""); }} className="text-xs text-slate-400 px-1.5">✕</button>
                      </div>
                    ) : (
                      <button onClick={() => setRecusaId(c.id)} className="flex items-center gap-1.5 text-xs bg-rose-50 text-rose-600 px-3 py-1.5 rounded-lg font-medium hover:bg-rose-100 transition-all">
                        <X className="w-3 h-3" /> Recusar
                      </button>
                    )}
                  </>
                )}
                {(c.status === "ACEITA" || c.status === "AGUARDANDO_PAGAMENTO") && (
                  <>
                    <button onClick={() => handleMarcarPago(c)} disabled={updating === c.id} className="flex items-center gap-1.5 text-xs bg-emerald-500 text-white px-3 py-1.5 rounded-lg font-medium hover:bg-emerald-600 transition-all disabled:opacity-50">
                      {updating === c.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />} {c.status === "ACEITA" ? "Marcar pago" : "Confirmar pagamento"}
                    </button>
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
                    <a href={whatsappLink(c, "comprovante")} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs bg-[#25D366]/10 text-[#1a9c50] px-3 py-1.5 rounded-lg font-medium hover:bg-[#25D366]/20 transition-all">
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
    </div>
  );
}