import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import PrivateImage from "@/components/PrivateImage";
import { HeartPulse, CalendarPlus, Apple, Stethoscope, UserPlus, Users } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import ConviteProfissionalCard from "@/components/ConviteProfissionalCard";
import ConviteLinkCard from "@/components/ConviteLinkCard";
import { LINK_CADASTRO_PACIENTE } from "@/lib/appLinks";
import { useUserRole } from "@/hooks/useUserRole";

export default function Home() {
  const { user, role, profissionalId } = useUserRole();
  const isProfissional = role === "profissional";
  const isPaciente = role === "paciente";
  const [profissionalAtual, setProfissionalAtual] = useState(null);
  const [profissionais, setProfissionais] = useState([]);
  const [loading, setLoading] = useState(true);
  const [conviteOpen, setConviteOpen] = useState(false);
  const [convitePacienteOpen, setConvitePacienteOpen] = useState(false);
  const [carregandoNomeProfissional, setCarregandoNomeProfissional] = useState(false);
  const [erroNomeProfissional, setErroNomeProfissional] = useState("");

  const carregarNomeProfissional = async () => {
    if (!isProfissional) return "";
    setCarregandoNomeProfissional(true);
    setErroNomeProfissional("");
    try {
      const idVinculado = user?.data?.profissional_id || user?.profissional_id || profissionalId;
      let profissional = null;
      if (idVinculado) {
        try {
          profissional = await base44.entities.Profissional.get(idVinculado);
        } catch {
          profissional = null;
        }
      }
      if (!profissional?.nome_completo && user?.email) {
        const correspondentes = await base44.entities.Profissional.filter({ email: user.email });
        profissional = correspondentes.find((item) => item.nome_completo) || profissional;
      }
      if (!profissional?.nome_completo?.trim()) {
        throw new Error("O cadastro do profissional não retornou o campo Nome completo.");
      }
      setProfissionalAtual(profissional);
      return profissional.nome_completo.trim();
    } catch (error) {
      setProfissionalAtual(null);
      setErroNomeProfissional("Não foi possível localizar seu Nome completo no cadastro de profissional. Peça à administração para conferir o vínculo da sua conta.");
      return "";
    } finally {
      setCarregandoNomeProfissional(false);
    }
  };

  const abrirConvitePaciente = async () => {
    if (isProfissional) {
      const nome = profissionalAtual?.nome_completo?.trim() || await carregarNomeProfissional();
      if (!nome) return;
    }
    setConvitePacienteOpen(true);
  };

  const nomeProfissional = profissionalAtual?.nome_completo?.trim() || "";
  const mensagemIndicacaoPaciente = isProfissional
    ? `Olá! Tudo bem? 😊\n\nAqui é o(a) Dr(a). ${nomeProfissional}.\n\nEstou utilizando um novo aplicativo para realizar meus atendimentos online: a CDN-CLÍNICA VIRTUAL.\n\nPor meio dele, você poderá realizar seu cadastro e ter acesso às informações necessárias para agendar seu atendimento comigo.\n\nSerá um prazer cuidar de você!\n\nAcesse o link e faça seu cadastro:`
    : "Olá! Cadastre seus dados na CDN-CLÍNICA VIRTUAL:";

  useEffect(() => {
    const loadProfissionais = () => {
      base44.entities.Profissional.filter({ ativo: true })
        .then(setProfissionais)
        .catch(() => {})
        .finally(() => setLoading(false));
    };
    loadProfissionais();
    const handleRealtime = (event) => {
      if (["Profissional", "*"].includes(event.detail?.entityName)) loadProfissionais();
    };
    window.addEventListener("base44:realtime", handleRealtime);
    return () => window.removeEventListener("base44:realtime", handleRealtime);
  }, []);

  const steps = [
    { icon: CalendarPlus, title: "Agende sua consulta", desc: "Escolha o profissional, serviço, data e horário disponível." },
    { icon: HeartPulse, title: "Receba sua confirmação", desc: "Pagamento e link da consulta online enviados pelo WhatsApp." },
    { icon: Apple, title: "Comece sua evolução", desc: "Atendimento online com profissional especialista." },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500 via-teal-500 to-emerald-600 px-6 sm:px-10 py-10 sm:py-16 shadow-xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full -ml-24 -mb-24" />
        <div className="relative">
          <div className="flex items-center gap-4 mb-5">
            <div className="w-20 h-20 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center flex-shrink-0">
              <HeartPulse className="w-10 h-10 text-white" />
            </div>
            <span className="text-white/90 font-display font-bold tracking-wide text-2xl sm:text-3xl">CDN-CLÍNICA VIRTUAL</span>
          </div>
          <h1 className="font-display text-6xl sm:text-7xl font-bold text-white leading-tight max-w-5xl">
            Sua saúde começa aqui
          </h1>
          <p className="text-white/80 mt-3 max-w-md leading-relaxed">
            Clínica multiprofissional com atendimento humanizado. Agende online, pague com Pix ou cartão e faça sua consulta por videochamada.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 mt-6">
            {!isProfissional && (
              <Link to="/agendar" className="inline-flex items-center justify-center gap-2 bg-white text-emerald-600 font-semibold px-6 py-3 rounded-xl shadow-lg hover:shadow-xl hover:scale-105 transition-all">
                <CalendarPlus className="w-5 h-5" /> Agendar consulta
              </Link>
            )}
            {isProfissional && (
              <button
                type="button"
                onClick={abrirConvitePaciente}
                disabled={carregandoNomeProfissional}
                className="inline-flex items-center justify-center gap-2 bg-white/15 backdrop-blur-sm text-white font-semibold px-6 py-3 rounded-xl border border-white/30 hover:bg-white/25 transition-all disabled:opacity-60"
              >
                <Users className="w-5 h-5" /> {carregandoNomeProfissional ? "Carregando seu cadastro..." : "Indique um paciente"}
              </button>
            )}
            {!isProfissional && !isPaciente && (
              <>
                <button
                  type="button"
                  onClick={() => setConviteOpen(true)}
                  className="inline-flex items-center justify-center gap-2 bg-white/15 backdrop-blur-sm text-white font-semibold px-6 py-3 rounded-xl border border-white/30 hover:bg-white/25 transition-all"
                >
                  <UserPlus className="w-5 h-5" /> Indique um profissional
                </button>
                <button
                  type="button"
                  onClick={() => setConvitePacienteOpen(true)}
                  className="inline-flex items-center justify-center gap-2 bg-white/15 backdrop-blur-sm text-white font-semibold px-6 py-3 rounded-xl border border-white/30 hover:bg-white/25 transition-all"
                >
                  <Users className="w-5 h-5" /> Indique um paciente
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {!isProfissional && (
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
      )}

      {!isProfissional && !isPaciente && (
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
                      <PrivateImage uri={p.foto_url} className="w-full h-full" fittingType="fill" />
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
      )}

      <Dialog open={conviteOpen} onOpenChange={setConviteOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-lg">Indique um profissional</DialogTitle>
          </DialogHeader>
          <ConviteProfissionalCard />
          <Link
            to="/seja-profissional"
            className="flex items-center justify-center gap-2 bg-emerald-500 text-white font-medium text-sm py-3 rounded-xl hover:bg-emerald-600 transition-all"
          >
            <UserPlus className="w-4 h-4" /> Ir para o cadastro do profissional
          </Link>
        </DialogContent>
      </Dialog>

      <Dialog open={convitePacienteOpen} onOpenChange={setConvitePacienteOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-lg">Indique um paciente</DialogTitle>
          </DialogHeader>
          {isProfissional && erroNomeProfissional ? (
            <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl p-3">{erroNomeProfissional}</p>
          ) : (
          <ConviteLinkCard
            link={LINK_CADASTRO_PACIENTE}
            titulo="Link e QR Code de cadastro de paciente"
            descricao="Compartilhe com o paciente para ele mesmo preencher os dados."
            whatsappTexto={mensagemIndicacaoPaciente}
          />
          )}
          <Link
            to="/seja-paciente"
            className="flex items-center justify-center gap-2 bg-emerald-500 text-white font-medium text-sm py-3 rounded-xl hover:bg-emerald-600 transition-all"
          >
            <Users className="w-4 h-4" /> Ir para o cadastro do paciente
          </Link>
        </DialogContent>
      </Dialog>

    </div>
  );
}