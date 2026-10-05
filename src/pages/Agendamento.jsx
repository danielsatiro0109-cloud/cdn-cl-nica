import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, ArrowRight, Check, Clock, Video, MapPin, Calendar, Loader2, MessageCircle, CreditCard, Stethoscope } from "lucide-react";
import ServicoCard from "@/components/ServicoCard";
import ProfissionalCard from "@/components/ProfissionalCard";

const todayStr = () => new Date().toISOString().split("T")[0];

function generateTimeSlots(durationMin) {
  const slots = [];
  const start = 8 * 60;
  const end = 18 * 60;
  for (let t = start; t + durationMin <= end; t += durationMin) {
    const h = Math.floor(t / 60);
    const m = t % 60;
    slots.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
  }
  return slots;
}

const objetivoOptions = [
  { value: "emagrecimento", label: "Emagrecimento" },
  { value: "ganho_massa", label: "Ganho de massa" },
  { value: "saude_clinica", label: "Saúde/Nutrição clínica" },
  { value: "esportivo", label: "Esportivo" },
];

export default function Agendamento() {
  const [step, setStep] = useState(1);
  const [servicos, setServicos] = useState([]);
  const [profissionais, setProfissionais] = useState([]);
  const [loadingServicos, setLoadingServicos] = useState(true);
  const [selectedServico, setSelectedServico] = useState(null);
  const [profissional, setProfissional] = useState(null);
  const [data, setData] = useState(todayStr());
  const [horario, setHorario] = useState(null);
  const [bookedSlots, setBookedSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [paciente, setPaciente] = useState({ nome_completo: "", telefone: "", email: "", objetivo: "emagrecimento" });
  const [modalidade, setModalidade] = useState("presencial");
  const [saving, setSaving] = useState(false);
  const [agendamento, setAgendamento] = useState(null);

  useEffect(() => {
    base44.entities.Servico.filter({ ativo: true })
      .then(setServicos)
      .catch(() => {})
      .finally(() => setLoadingServicos(false));
    base44.entities.Profissional.filter({ ativo: true })
      .then(setProfissionais)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!data) return;
    setLoadingSlots(true);
    setHorario(null);
    const filter = { data };
    if (profissional?.id) filter.profissional_id = profissional.id;
    base44.entities.Consulta.filter(filter)
      .then((list) => {
        setBookedSlots((list || []).filter((a) => a.status !== "CANCELADA" && a.status !== "RECUSADA").map((a) => a.horario));
      })
      .catch(() => setBookedSlots([]))
      .finally(() => setLoadingSlots(false));
  }, [data, profissional]);

  const availableSlots = selectedServico
    ? generateTimeSlots(selectedServico.duracao_minutos || 60).filter((s) => !bookedSlots.includes(s))
    : [];

  const handleSubmit = async () => {
    setSaving(true);
    try {
      const created = await base44.entities.Consulta.create({
        paciente_nome: paciente.nome_completo,
        paciente_telefone: paciente.telefone,
        tipo_consulta: selectedServico.nome,
        data,
        horario,
        duracao_minutos: selectedServico.duracao_minutos,
        modalidade,
        status: "SOLICITADA",
        valor: selectedServico.valor,
        profissional_id: profissional?.id,
        profissional_nome: profissional?.nome_completo,
      });
      setAgendamento(created);
      setStep(5);
    } catch (e) {} finally {
      setSaving(false);
    }
  };

  const whatsappLink = () => {
    const phone = (agendamento?.paciente_telefone || "").replace(/\D/g, "");
    const prof = agendamento?.profissional_nome ? `\n🩺 ${agendamento.profissional_nome}` : "";
    const msg = `Olá ${agendamento?.paciente_nome}! Sua consulta na PROCLÍNICA VIRTUAL foi solicitada:\n\n📅 ${new Date(agendamento?.data + "T00:00").toLocaleDateString("pt-BR")} às ${agendamento?.horario}\n🩺 ${agendamento?.tipo_consulta}${prof}\n${agendamento?.modalidade === "online" ? "💻 Consulta online" : "📍 Presencial"}\n💰 Valor: R$ ${Number(agendamento?.valor).toFixed(2)}\n\nAguarde a confirmação do profissional. Em breve enviaremos o link de pagamento.`;
    return `https://wa.me/55${phone}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-emerald-600 mb-4 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Voltar
      </Link>

      <h1 className="font-display text-2xl font-bold text-slate-800 mb-1">Agendar consulta</h1>

      {step < 5 && (
        <div className="flex items-center gap-2 mb-6 mt-4">
          {[1, 2, 3, 4].map((s) => (
            <div key={s} className={`h-1.5 flex-1 rounded-full transition-colors ${s <= step ? "bg-emerald-500" : "bg-slate-200"}`} />
          ))}
        </div>
      )}

      {/* Step 1: Service */}
      {step === 1 && (
        <div>
          <p className="text-sm text-slate-500 mb-4">Escolha o tipo de consulta:</p>
          {loadingServicos ? (
            <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-emerald-400" /></div>
          ) : (
            <div className="space-y-3">
              {servicos.map((s) => (
                <ServicoCard
                  key={s.id}
                  servico={s}
                  selected={selectedServico?.id === s.id}
                  onClick={() => {
                    setSelectedServico(s);
                    if (s.modalidade === "online") setModalidade("online");
                    if (s.modalidade === "presencial") setModalidade("presencial");
                  }}
                />
              ))}
            </div>
          )}
          {selectedServico && (
            <button onClick={() => setStep(2)} className="mt-6 w-full flex items-center justify-center gap-2 bg-emerald-500 text-white font-medium py-3 rounded-xl shadow-md hover:bg-emerald-600 transition-all">
              Continuar <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Step 2: Professional + Date & Time */}
      {step === 2 && (
        <div>
          {/* Professional selection */}
          <label className="text-sm font-medium text-slate-700 mb-2 block">Quem vai atender?</label>
          {profissionais.length === 0 ? (
            <div className="text-center py-6 bg-amber-50 rounded-xl border border-amber-100 mb-4">
              <Stethoscope className="w-8 h-8 text-amber-300 mx-auto mb-2" />
              <p className="text-xs text-amber-700">Nenhum profissional cadastrado. O atendimento será designado pela clínica.</p>
            </div>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-3 mb-4 -mx-1 px-1">
              {profissionais.map((p) => (
                <div key={p.id} className="flex-shrink-0">
                  <ProfissionalCard profissional={p} selected={profissional?.id === p.id} onClick={() => setProfissional(p)} compact />
                </div>
              ))}
            </div>
          )}

          <div className="mb-4">
            <label className="text-sm font-medium text-slate-700 mb-2 block">Data</label>
            <input
              type="date"
              min={todayStr()}
              value={data}
              onChange={(e) => setData(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent"
            />
          </div>
          <label className="text-sm font-medium text-slate-700 mb-2 block">Horários disponíveis</label>
          {loadingSlots ? (
            <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-emerald-400" /></div>
          ) : availableSlots.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">Nenhum horário disponível para esta data. Tente outra data ou profissional.</p>
          ) : (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
              {availableSlots.map((slot) => (
                <button
                  key={slot}
                  onClick={() => setHorario(slot)}
                  className={`py-2.5 rounded-xl text-sm font-medium transition-all ${
                    horario === slot
                      ? "bg-emerald-500 text-white shadow-md"
                      : "bg-white border border-slate-200 text-slate-600 hover:border-emerald-300"
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          )}
          <div className="flex gap-3 mt-6">
            <button onClick={() => setStep(1)} className="flex-1 flex items-center justify-center gap-2 border border-slate-200 text-slate-600 font-medium py-3 rounded-xl hover:bg-slate-50 transition-all">
              <ArrowLeft className="w-4 h-4" /> Voltar
            </button>
            <button onClick={() => horario && setStep(3)} disabled={!horario} className="flex-1 flex items-center justify-center gap-2 bg-emerald-500 text-white font-medium py-3 rounded-xl shadow-md hover:bg-emerald-600 transition-all disabled:opacity-40">
              Continuar <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Patient info + modalidade */}
      {step === 3 && (
        <div className="space-y-4">
          <p className="text-sm text-slate-500">Seus dados de contato:</p>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">Nome completo *</label>
            <input
              value={paciente.nome_completo}
              onChange={(e) => setPaciente({ ...paciente, nome_completo: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
              placeholder="Seu nome"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">Telefone/WhatsApp *</label>
            <input
              value={paciente.telefone}
              onChange={(e) => setPaciente({ ...paciente, telefone: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
              placeholder="(11) 99999-9999"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">E-mail</label>
            <input
              value={paciente.email}
              onChange={(e) => setPaciente({ ...paciente, email: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
              placeholder="seu@email.com"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">Objetivo</label>
            <select
              value={paciente.objetivo}
              onChange={(e) => setPaciente({ ...paciente, objetivo: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 bg-white"
            >
              {objetivoOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          {selectedServico.modalidade === "ambos" && (
            <div>
              <label className="text-sm font-medium text-slate-700 mb-1.5 block">Modalidade</label>
              <div className="flex gap-3">
                <button
                  onClick={() => setModalidade("presencial")}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-medium border-2 transition-all ${modalidade === "presencial" ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-200 text-slate-500"}`}
                >
                  <MapPin className="w-4 h-4" /> Presencial
                </button>
                <button
                  onClick={() => setModalidade("online")}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-medium border-2 transition-all ${modalidade === "online" ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-200 text-slate-500"}`}
                >
                  <Video className="w-4 h-4" /> Online
                </button>
              </div>
            </div>
          )}
          <div className="flex gap-3 mt-2">
            <button onClick={() => setStep(2)} className="flex-1 flex items-center justify-center gap-2 border border-slate-200 text-slate-600 font-medium py-3 rounded-xl hover:bg-slate-50 transition-all">
              <ArrowLeft className="w-4 h-4" /> Voltar
            </button>
            <button
              onClick={() => setStep(4)}
              disabled={!paciente.nome_completo || !paciente.telefone}
              className="flex-1 flex items-center justify-center gap-2 bg-emerald-500 text-white font-medium py-3 rounded-xl shadow-md hover:bg-emerald-600 transition-all disabled:opacity-40"
            >
              Continuar <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Review */}
      {step === 4 && (
        <div>
          <div className="bg-white rounded-2xl border border-slate-100 p-5 space-y-3 shadow-sm">
            <div className="flex items-center gap-2 text-slate-800 font-semibold border-b border-slate-50 pb-3">
              <Calendar className="w-4 h-4 text-emerald-500" /> Resumo do agendamento
            </div>
            <div className="text-sm space-y-2 text-slate-600">
              <div className="flex justify-between"><span className="text-slate-400">Serviço</span><span className="font-medium">{selectedServico.nome}</span></div>
              {profissional && (
                <div className="flex justify-between"><span className="text-slate-400">Profissional</span><span className="font-medium">{profissional.nome_completo}</span></div>
              )}
              <div className="flex justify-between"><span className="text-slate-400">Data</span><span className="font-medium">{new Date(data + "T00:00").toLocaleDateString("pt-BR")}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Horário</span><span className="font-medium">{horario}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Duração</span><span className="font-medium">{selectedServico.duracao_minutos} min</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Modalidade</span><span className="font-medium capitalize">{modalidade === "online" ? "Online" : "Presencial"}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Paciente</span><span className="font-medium">{paciente.nome_completo}</span></div>
              <div className="flex justify-between items-center pt-2 border-t border-slate-50">
                <span className="text-slate-400">Valor</span>
                <span className="font-bold text-emerald-600 text-lg">R$ {Number(selectedServico.valor).toFixed(2)}</span>
              </div>
            </div>
          </div>
          <div className="mt-4 bg-blue-50 border border-blue-100 rounded-xl p-4 text-xs text-blue-700 leading-relaxed">
            <CreditCard className="w-4 h-4 inline mr-1" />
            Ao confirmar, sua consulta será solicitada. O profissional confirmará e enviará o link de pagamento pelo WhatsApp.
          </div>
          <div className="flex gap-3 mt-6">
            <button onClick={() => setStep(3)} className="flex-1 flex items-center justify-center gap-2 border border-slate-200 text-slate-600 font-medium py-3 rounded-xl hover:bg-slate-50 transition-all">
              <ArrowLeft className="w-4 h-4" /> Voltar
            </button>
            <button
              onClick={handleSubmit}
              disabled={saving}
              className="flex-1 flex items-center justify-center gap-2 bg-emerald-500 text-white font-medium py-3 rounded-xl shadow-md hover:bg-emerald-600 transition-all disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              Confirmar agendamento
            </button>
          </div>
        </div>
      )}

      {/* Step 5: Success */}
      {step === 5 && agendamento && (
        <div className="text-center py-6">
          <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
            <Check className="w-8 h-8 text-emerald-600" />
          </div>
          <h2 className="font-display text-xl font-bold text-slate-800">Consulta solicitada!</h2>
          <p className="text-sm text-slate-500 mt-1">Aguarde a confirmação do profissional. Você receberá o link de pagamento pelo WhatsApp.</p>
          <div className="bg-white rounded-2xl border border-slate-100 p-5 mt-5 text-left shadow-sm">
            <div className="text-sm space-y-2 text-slate-600">
              <div className="flex justify-between"><span className="text-slate-400">Serviço</span><span className="font-medium">{agendamento.tipo_consulta}</span></div>
              {agendamento.profissional_nome && (
                <div className="flex justify-between"><span className="text-slate-400">Profissional</span><span className="font-medium">{agendamento.profissional_nome}</span></div>
              )}
              <div className="flex justify-between"><span className="text-slate-400">Data</span><span className="font-medium">{new Date(agendamento.data + "T00:00").toLocaleDateString("pt-BR")}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Horário</span><span className="font-medium">{agendamento.horario}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Modalidade</span><span className="font-medium capitalize">{agendamento.modalidade === "online" ? "Online" : "Presencial"}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Valor</span><span className="font-medium">R$ {Number(agendamento.valor).toFixed(2)}</span></div>
              <div className="flex justify-between pt-2 border-t border-slate-50"><span className="text-slate-400">Status</span><span className="font-medium text-blue-600">Solicitada</span></div>
            </div>
          </div>
          <a
            href={whatsappLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 w-full flex items-center justify-center gap-2 bg-[#25D366] text-white font-medium py-3 rounded-xl shadow-md hover:opacity-90 transition-all"
          >
            <MessageCircle className="w-4 h-4" /> Enviar detalhes pelo WhatsApp
          </a>
          <Link to="/" className="mt-3 block w-full text-center text-sm text-slate-500 hover:text-emerald-600 transition-colors">
            Voltar ao início
          </Link>
        </div>
      )}
    </div>
  );
}