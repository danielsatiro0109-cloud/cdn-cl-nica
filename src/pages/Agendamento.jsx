import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, ArrowRight, Calendar, Loader2, Video, MapPin, CreditCard, Stethoscope, ShieldCheck, Copy, Check, MessageCircle } from "lucide-react";
import ServicoCard from "@/components/ServicoCard";
import ProfissionalCard from "@/components/ProfissionalCard";
import { horariosDoDia } from "@/lib/horarios";
import { textoPagamento, linkWhatsApp } from "@/lib/mensagensWhatsApp";

const todayStr = () => {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
};

const objetivoOptions = [
  { value: "emagrecimento", label: "Emagrecimento" },
  { value: "ganho_massa", label: "Ganho de massa" },
  { value: "saude_clinica", label: "Saúde/Nutrição clínica" },
  { value: "esportivo", label: "Esportivo" },
];

const emailValido = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || "").trim());

const dadosPacienteFormulario = (dados = {}, usuario = {}) => ({
  nome_completo: dados.nome_completo || usuario.full_name || "",
  telefone: dados.telefone || "",
  email: dados.email || usuario.email || "",
  cpf: dados.cpf || "",
  rg: dados.rg || "",
  endereco: dados.endereco || "",
  data_nascimento: dados.data_nascimento || "",
  objetivo: dados.objetivo || "emagrecimento",
  alergias: dados.alergias || "",
  medicamentos: dados.medicamentos || "",
  observacoes: dados.observacoes || "",
  historico: dados.historico || "",
});

export default function Agendamento() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [user, setUser] = useState(null);
  const [servicos, setServicos] = useState([]);
  const [profissionais, setProfissionais] = useState([]);
  const [profissionalVinculado, setProfissionalVinculado] = useState(null);
  const [pacienteComVinculo, setPacienteComVinculo] = useState(false);
  const [loadingServicos, setLoadingServicos] = useState(true);
  const [selectedServico, setSelectedServico] = useState(null);
  const [profissional, setProfissional] = useState(null);
  const [data, setData] = useState(todayStr());
  const [horario, setHorario] = useState(null);
  const [disponibilidades, setDisponibilidades] = useState([]);
  const [horariosOcupados, setHorariosOcupados] = useState([]);
  const [datasDisponiveis, setDatasDisponiveis] = useState([]);
  const [loadingDatas, setLoadingDatas] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [paciente, setPaciente] = useState(() => dadosPacienteFormulario());
  const [consentimento, setConsentimento] = useState(false);
  const [precisaConsentimento, setPrecisaConsentimento] = useState(true);
  const [modalidade, setModalidade] = useState("presencial");
  const [saving, setSaving] = useState(false);
  const [agendamento, setAgendamento] = useState(null);
  const [metodoPagamento, setMetodoPagamento] = useState("pix");
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState(null);
  const [initPoint, setInitPoint] = useState(null);
  const [pixData, setPixData] = useState(null);
  const [pixCopiado, setPixCopiado] = useState(false);
  const [copiadoCobranca, setCopiadoCobranca] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    base44.auth.me()
      .then(async (usuario) => {
        setUser(usuario);
        // A lista administrativa inclui todos os cadastros, inclusive inativos.
        if (usuario.role === "admin") {
          const todos = [];
          for (let skip = 0; ; skip += 100) {
            const pagina = await base44.entities.Profissional.list("nome_completo", 100, skip);
            const itens = Array.isArray(pagina) ? pagina : (pagina?.items || []);
            todos.push(...itens);
            if (itens.length < 100) break;
          }
          setProfissionais(todos);
          setPacienteComVinculo(false);
          const registrosPaciente = await base44.entities.Paciente
            .filter({ email: usuario.email }, { limit: 1 })
            .catch(() => []);
          const perfilAdmin = (Array.isArray(registrosPaciente) ? registrosPaciente : (registrosPaciente?.items || []))[0];
          setPaciente(dadosPacienteFormulario(perfilAdmin || {}, usuario));
          if (perfilAdmin?.consentimento_lgpd_em) setPrecisaConsentimento(false);
          return;
        }
        // Recupera o profissional principal da indicação para pré-selecionar a agenda.
        const vinculo = await base44.functions.invoke("indicacaoPaciente", { acao: "portal" }).catch(() => null);
        const profissionalDoVinculo = vinculo?.data?.profissional_indicado || null;
        const possuiIndicacao = !!(vinculo?.data?.paciente?.profissional_indicacao_id || profissionalDoVinculo?.id);
        setProfissionalVinculado(profissionalDoVinculo?.id || null);
        setPacienteComVinculo(possuiIndicacao);
        const catalogo = await base44.functions.invoke("indicacaoPaciente", { acao: "catalogo" }).catch(() => null);
        const listaCatalogo = catalogo?.data?.profissionais || [];
        const listaComIndicacao = profissionalDoVinculo?.id && !listaCatalogo.some((p) => p.id === profissionalDoVinculo.id)
          ? [profissionalDoVinculo, ...listaCatalogo]
          : listaCatalogo;
        setProfissionais(listaComIndicacao);
        if (profissionalDoVinculo?.id) setProfissional(profissionalDoVinculo);
        else setProfissional(null);
        // O portal recupera o cadastro completo do paciente com permissão segura
        // (inclusive quando o registro foi criado pela clínica).
        let existente = vinculo?.data?.paciente || null;
        if (!existente) {
          const porEmail = await base44.entities.Paciente
            .filter({ email: usuario.email }, { limit: 1 })
            .catch(() => []);
          existente = (Array.isArray(porEmail) ? porEmail : (porEmail?.items || []))[0] || null;
        }
        setPaciente(dadosPacienteFormulario(existente || {}, usuario));
        if (existente?.consentimento_lgpd_em) setPrecisaConsentimento(false);
      })
      .catch(() => base44.auth.redirectToLogin(window.location.href));

    base44.entities.Servico.filter({ ativo: true })
      .then((lista) => setServicos(Array.isArray(lista) ? lista : (lista?.items || [])))
      .catch(() => {})
      .finally(() => setLoadingServicos(false));
    // A lista de profissionais é carregada após identificar o perfil.

  }, []);

  useEffect(() => {
    if (!profissionalVinculado || profissional) return;
    const indicado = profissionais.find((p) => p.id === profissionalVinculado);
    if (indicado) setProfissional(indicado);
  }, [profissionalVinculado, profissionais, profissional]);

  useEffect(() => {
    if (!profissional?.id || !selectedServico?.id || user?.role === "admin") {
      setDatasDisponiveis([]);
      return;
    }
    let ativo = true;
    setLoadingDatas(true);
    base44.functions.invoke("agendaDisponivelPeriodo", {
      profissional_id: profissional.id,
      duracao_minutos: selectedServico.duracao_minutos,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Manaus",
    }).then((res) => {
      if (!ativo) return;
      const datas = res?.data?.datas || [];
      setDatasDisponiveis(datas);
      if (!datas.some((item) => item.data === data)) {
        setData(datas[0]?.data || todayStr());
        setHorario(null);
      }
    }).catch(() => {
      if (ativo) setDatasDisponiveis([]);
    }).finally(() => {
      if (ativo) setLoadingDatas(false);
    });
    return () => { ativo = false; };
  }, [profissional?.id, selectedServico?.id, user?.role]);

  useEffect(() => {
    if (!profissional?.id || !data) return;
    setLoadingSlots(true);
    setHorario(null);
    Promise.all([
      base44.entities.Disponibilidade.filter({ profissional_id: profissional.id }).catch(() => []),
      base44.functions
        .invoke("horariosOcupados", { profissional_id: profissional.id, data })
        .then((res) => res?.data?.ocupados || [])
        .catch(() => []),
    ]).then(([disp, ocupados]) => {
      setDisponibilidades(Array.isArray(disp) ? disp : (disp?.items || []));
      setHorariosOcupados(ocupados);
    }).finally(() => setLoadingSlots(false));
  }, [profissional, data]);

  useEffect(() => {
    const handleRealtime = async (event) => {
      const entityName = event.detail?.entityName;
      if (entityName === "Servico") {
        const lista = await base44.entities.Servico.filter({ ativo: true }).catch(() => []);
        setServicos(Array.isArray(lista) ? lista : (lista?.items || []));
      }
      if (entityName === "Profissional") {
        let lista = [];
        if (user?.role === "admin") {
          const pagina = await base44.entities.Profissional.list("nome_completo", 100).catch(() => []);
          lista = Array.isArray(pagina) ? pagina : (pagina?.items || []);
        } else {
          const res = await base44.functions.invoke("indicacaoPaciente", { acao: "catalogo" }).catch(() => null);
          lista = res?.data?.profissionais || [];
        }
        setProfissionais(lista);
      }
      if (["Disponibilidade", "Consulta"].includes(entityName) && profissional?.id && data) {
        const [disp, ocupados] = await Promise.all([
          base44.entities.Disponibilidade.filter({ profissional_id: profissional.id }).catch(() => []),
          base44.functions.invoke("horariosOcupados", { profissional_id: profissional.id, data })
            .then((res) => res?.data?.ocupados || []).catch(() => []),
        ]);
        setDisponibilidades(Array.isArray(disp) ? disp : (disp?.items || []));
        setHorariosOcupados(ocupados);
      }
    };
    window.addEventListener("base44:realtime", handleRealtime);
    return () => window.removeEventListener("base44:realtime", handleRealtime);
  }, [profissional, data, user]);

  const availableSlots = selectedServico && profissional
    ? user?.role !== "admin"
      ? (datasDisponiveis.find((item) => item.data === data)?.horarios || [])
      : horariosDoDia(disponibilidades, data, selectedServico.duracao_minutos).filter((s) => !horariosOcupados.includes(s))
    : [];
  const dadosPacienteOk =
    paciente.nome_completo.trim().length > 2 &&
    paciente.telefone.replace(/\D/g, "").length >= 10 &&
    emailValido(paciente.email) &&
    (!precisaConsentimento || consentimento);

  const handleSubmit = async () => {
    setSaving(true);
    setErro("");
    try {
      const res = await base44.functions.invoke("agendarConsulta", {
        nome_completo: paciente.nome_completo.trim(),
        telefone: paciente.telefone,
        email: paciente.email,
        cpf: paciente.cpf,
        rg: paciente.rg,
        endereco: paciente.endereco,
        data_nascimento: paciente.data_nascimento,
        alergias: paciente.alergias,
        medicamentos: paciente.medicamentos,
        observacoes: paciente.observacoes,
        historico: paciente.historico,
        data,
        horario,
        servico_id: selectedServico.id,
        profissional_id: profissional.id,
        objetivo: paciente.objetivo,
        modalidade,
        consentimento_lgpd: consentimento || !precisaConsentimento,
      });
      setAgendamento(res?.data?.consulta);
      setStep(5);
    } catch (e) {
      const mensagem = e?.response?.data?.error || e?.data?.error || "Não foi possível concluir o agendamento.";
      setErro(mensagem);
      if (mensagem.toLowerCase().includes("indisponível")) {
        setStep(2);
        setHorario(null);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCheckout = async () => {
    setCheckoutLoading(true);
    setCheckoutError(null);
    try {
      setInitPoint(null);
      setPixData(null);
      const response = await base44.functions.invoke("createMercadoPagoPreference", {
        consulta_id: agendamento.id,
        metodo: metodoPagamento,
        payer_email: paciente.email,
      });
      const dados = response?.data || {};
      if (metodoPagamento === "pix" && dados.pix?.qr_code) {
        setPixData(dados.pix);
      } else if (dados.status === "aprovado") {
        navigate(`/pagamento/sucesso?external_reference=${encodeURIComponent(agendamento.id)}`, { replace: true });
      } else if (dados.init_point) {
        setInitPoint(dados.init_point);
      } else {
        setCheckoutError("Não foi possível gerar os dados de pagamento. Tente novamente.");
      }
    } catch (e) {
      setCheckoutError(e?.response?.data?.error || "Não foi possível iniciar o pagamento. Tente novamente.");
    } finally {
      setCheckoutLoading(false);
    }
  };

  // Mantém a CDN acompanhando o pagamento mesmo quando o Checkout Pro está em outra aba.
  // Ao voltar o foco para a CDN, consulta imediatamente; isso evita depender do botão
  // "Voltar para CDN Serviço e Comércio" do Mercado Pago.
  useEffect(() => {
    if (step !== 5 || (!initPoint && !pixData) || !agendamento?.id) return undefined;

    let ativo = true;
    let timer = null;
    let consultando = false;
    let finalizado = false;
    let tentativas = 0;

    const agendarConsulta = (atraso) => {
      if (!ativo || finalizado) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(consultarPagamento, atraso);
    };

    const consultarPagamento = async () => {
      if (!ativo || finalizado || consultando) return;
      consultando = true;
      tentativas += 1;
      try {
        const resposta = await base44.functions.invoke("verificarPagamentoRetorno", { consulta_id: agendamento.id });
        const dados = resposta?.data || resposta || {};

        if (dados.status === "aprovado") {
          finalizado = true;
          navigate(`/pagamento/sucesso?external_reference=${encodeURIComponent(agendamento.id)}`, { replace: true });
          return;
        }
        if (dados.status === "falha") {
          finalizado = true;
          navigate(`/pagamento/falha?external_reference=${encodeURIComponent(agendamento.id)}`, { replace: true });
          return;
        }
      } catch (error) {
        console.warn("Ainda não foi possível consultar a confirmação do pagamento.", error);
      } finally {
        consultando = false;
      }

      // Continua por até 30 minutos em primeiro plano; em segundo plano reduz a frequência.
      if (ativo && !finalizado && tentativas < 360) {
        agendarConsulta(document.visibilityState === "visible" ? 5000 : 15000);
      }
    };

    const consultarAoRetornar = () => {
      if (document.visibilityState === "visible") agendarConsulta(250);
    };

    document.addEventListener("visibilitychange", consultarAoRetornar);
    window.addEventListener("focus", consultarAoRetornar);
    window.addEventListener("pageshow", consultarAoRetornar);

    agendarConsulta(1500);

    return () => {
      ativo = false;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", consultarAoRetornar);
      window.removeEventListener("focus", consultarAoRetornar);
      window.removeEventListener("pageshow", consultarAoRetornar);
    };
  }, [step, initPoint, pixData, agendamento?.id, navigate]);

  const textoCobranca = () => textoPagamento(agendamento || {}, initPoint);

  const copiarCobranca = async () => {
    await navigator.clipboard.writeText(textoCobranca());
    setCopiadoCobranca(true);
    setTimeout(() => setCopiadoCobranca(false), 2000);
  };

  const abrirWhatsAppCobranca = () => {
    const url = linkWhatsApp(paciente.telefone, textoCobranca());
    if (url) window.open(url, "_blank", "noopener,noreferrer");
  };

  const inputClass = "w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400";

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

      {/* Step 2: Patients with a referral go directly to the professional's available dates. */}
      {step === 2 && (
        <div>
          {pacienteComVinculo && (
            <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="text-sm font-semibold text-emerald-800">Atendimento por indicação</p>
              <p className="text-sm text-emerald-700 mt-1">Seu cadastro está vinculado diretamente a {profissional?.nome_completo || "um profissional indicado"}. O agendamento seguirá com esse profissional.</p>
            </div>
          )}
          {!pacienteComVinculo && (
            <>
              <label className="text-sm font-medium text-slate-700 mb-2 block">Quem vai atender? *</label>
              {user?.role === "admin" && <p className="text-xs text-slate-500 mb-2">Todos os profissionais cadastrados. Inativos não podem receber novos agendamentos.</p>}
              {profissionais.length === 0 ? (
                <div className="text-center py-6 bg-amber-50 rounded-xl border border-amber-100 mb-4">
                  <Stethoscope className="w-8 h-8 text-amber-300 mx-auto mb-2" />
                  <p className="text-xs text-amber-700">Nenhum profissional disponível no momento.</p>
                </div>
              ) : (
                <div className="flex gap-3 overflow-x-auto pb-3 mb-4 -mx-1 px-1">
                  {profissionais.map((p) => (
                    <div key={p.id} className="flex-shrink-0">
                      <div className={p.ativo === false ? "opacity-50 pointer-events-none" : ""}>
                        <ProfissionalCard profissional={p} selected={profissional?.id === p.id} onClick={() => { if (p.ativo !== false) { setProfissional(p); setHorario(null); } }} compact />
                        {p.ativo === false && <p className="text-xs text-rose-600">Inativo</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {user?.role === "admin" ? (
            <div className="mb-4">
              <label className="text-sm font-medium text-slate-700 mb-2 block">Data</label>
              <input type="date" min={todayStr()} value={data} onChange={(e) => setData(e.target.value)} className={inputClass} />
            </div>
          ) : (
            <div className="mb-4">
              <label className="text-sm font-medium text-slate-700 mb-2 block">Escolha uma data disponível</label>
              {loadingDatas ? (
                <div className="flex justify-center py-6"><Loader2 className="w-6 h-6 animate-spin text-emerald-400" /></div>
              ) : !profissional ? (
                <p className="text-sm text-slate-400 py-5 text-center">Aguardando identificação do profissional.</p>
              ) : datasDisponiveis.length === 0 ? (
                <p className="text-sm text-slate-400 py-5 text-center">Não há datas com horários disponíveis nos próximos 60 dias.</p>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {datasDisponiveis.map((item) => {
                    const dia = new Date(item.data + "T00:00:00");
                    const semana = dia.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");
                    const dataCurta = dia.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", "");
                    return (
                      <button key={item.data} onClick={() => { setData(item.data); setHorario(null); }} className={data === item.data ? "rounded-xl border border-emerald-500 bg-emerald-50 text-emerald-700 px-2 py-3 text-center" : "rounded-xl border border-slate-200 bg-white text-slate-600 hover:border-emerald-300 px-2 py-3 text-center"}>
                        <span className="block text-xs capitalize">{semana}</span>
                        <span className="block text-sm font-semibold">{dataCurta}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
          <label className="text-sm font-medium text-slate-700 mb-2 block">Horários disponíveis</label>
          {!profissional ? (
            <p className="text-sm text-slate-400 py-8 text-center">Escolha um profissional para ver os horários.</p>
          ) : loadingSlots ? (
            <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-emerald-400" /></div>
          ) : availableSlots.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">Nenhum horário disponível para esta data. Tente outra data.</p>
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
            <input value={paciente.nome_completo} onChange={(e) => setPaciente({ ...paciente, nome_completo: e.target.value })} className={inputClass} placeholder="Seu nome" />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">Telefone/WhatsApp *</label>
            <input
              value={paciente.telefone}
              onChange={(e) => setPaciente({ ...paciente, telefone: e.target.value.replace(/\D/g, "").slice(0, 11) })}
              inputMode="numeric"
              className={inputClass}
              placeholder="11999999999"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">E-mail *</label>
            <input value={paciente.email} onChange={(e) => setPaciente({ ...paciente, email: e.target.value })} type="email" className={inputClass} placeholder="seu@email.com" />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">CPF</label>
            <input
              value={paciente.cpf}
              onChange={(e) => setPaciente({ ...paciente, cpf: e.target.value.replace(/\D/g, "").slice(0, 11) })}
              inputMode="numeric"
              className={inputClass}
              placeholder="Somente números"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">RG</label>
            <input value={paciente.rg} onChange={(e) => setPaciente({ ...paciente, rg: e.target.value })} className={inputClass} placeholder="Número do RG" />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">Endereço</label>
            <input value={paciente.endereco} onChange={(e) => setPaciente({ ...paciente, endereco: e.target.value })} className={inputClass} placeholder="Rua, número, bairro, cidade" />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">Data de nascimento</label>
            <input type="date" value={paciente.data_nascimento} onChange={(e) => setPaciente({ ...paciente, data_nascimento: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">Objetivo</label>
            <select value={paciente.objetivo} onChange={(e) => setPaciente({ ...paciente, objetivo: e.target.value })} className={`${inputClass} bg-white`}>
              {objetivoOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">Alergias</label>
            <input value={paciente.alergias} onChange={(e) => setPaciente({ ...paciente, alergias: e.target.value })} className={inputClass} placeholder="Alergias conhecidas" />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">Medicamentos em uso</label>
            <input value={paciente.medicamentos} onChange={(e) => setPaciente({ ...paciente, medicamentos: e.target.value })} className={inputClass} placeholder="Medicamentos atuais" />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">Histórico relevante</label>
            <textarea value={paciente.historico} onChange={(e) => setPaciente({ ...paciente, historico: e.target.value })} rows={3} className={`${inputClass} resize-none`} placeholder="Histórico relevante para o atendimento" />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">Observações</label>
            <textarea value={paciente.observacoes} onChange={(e) => setPaciente({ ...paciente, observacoes: e.target.value })} rows={2} className={`${inputClass} resize-none`} placeholder="Observações adicionais" />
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
          {precisaConsentimento && (
            <label className="flex items-start gap-2.5 bg-slate-50 rounded-xl p-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={consentimento}
                onChange={(e) => setConsentimento(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-emerald-500"
              />
              <span className="text-xs text-slate-600 leading-relaxed">
                <ShieldCheck className="w-3.5 h-3.5 inline mr-1 text-emerald-600" />
                Autorizo o tratamento dos meus dados pessoais e de saúde para fins de atendimento (LGPD) *
              </span>
            </label>
          )}
          <div className="flex gap-3 mt-2">
            <button onClick={() => setStep(2)} className="flex-1 flex items-center justify-center gap-2 border border-slate-200 text-slate-600 font-medium py-3 rounded-xl hover:bg-slate-50 transition-all">
              <ArrowLeft className="w-4 h-4" /> Voltar
            </button>
            <button
              onClick={() => setStep(4)}
              disabled={!dadosPacienteOk}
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
            Ao continuar, você será direcionado ao pagamento via Mercado Pago (Pix ou cartão).
          </div>
          {erro && <p className="text-xs text-rose-500 mt-3 text-center">{erro}</p>}
          <div className="flex gap-3 mt-6">
            <button onClick={() => setStep(3)} className="flex-1 flex items-center justify-center gap-2 border border-slate-200 text-slate-600 font-medium py-3 rounded-xl hover:bg-slate-50 transition-all">
              <ArrowLeft className="w-4 h-4" /> Voltar
            </button>
            <button
              onClick={handleSubmit}
              disabled={saving}
              className="flex-1 flex items-center justify-center gap-2 bg-emerald-500 text-white font-medium py-3 rounded-xl shadow-md hover:bg-emerald-600 transition-all disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
              Ir para pagamento
            </button>
          </div>
        </div>
      )}

      {/* Step 5: Checkout */}
      {step === 5 && agendamento && (
        <div>
          <h2 className="font-display text-xl font-bold text-slate-800 mb-1">Pagamento</h2>
          <p className="text-sm text-slate-500 mb-5">Escolha a forma de pagamento e finalize.</p>

          <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm mb-4">
            <div className="flex items-center gap-2 text-slate-800 font-semibold border-b border-slate-50 pb-3 mb-2">
              <Calendar className="w-4 h-4 text-emerald-500" /> Resumo
            </div>
            <div className="text-sm space-y-2 text-slate-600">
              <div className="flex justify-between"><span className="text-slate-400">Serviço</span><span className="font-medium">{agendamento.tipo_consulta}</span></div>
              {agendamento.profissional_nome && (
                <div className="flex justify-between"><span className="text-slate-400">Profissional</span><span className="font-medium">{agendamento.profissional_nome}</span></div>
              )}
              <div className="flex justify-between"><span className="text-slate-400">Data</span><span className="font-medium">{new Date(agendamento.data + "T00:00").toLocaleDateString("pt-BR")}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Horário</span><span className="font-medium">{agendamento.horario}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Modalidade</span><span className="font-medium">{agendamento.modalidade === "online" ? "Online" : "Presencial"}</span></div>
              <div className="flex justify-between items-center pt-2 border-t border-slate-50">
                <span className="text-slate-400">Valor</span>
                <span className="font-bold text-emerald-600 text-lg">R$ {Number(agendamento.valor).toFixed(2)}</span>
              </div>
            </div>
          </div>

          <label className="text-sm font-medium text-slate-700 mb-2 block">Forma de pagamento</label>
          <div className="flex gap-3 mb-5">
            <button
              onClick={() => setMetodoPagamento("pix")}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-medium border-2 transition-all ${metodoPagamento === "pix" ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-200 text-slate-500"}`}
            >
              Pix
            </button>
            <button
              onClick={() => setMetodoPagamento("cartao")}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-medium border-2 transition-all ${metodoPagamento === "cartao" ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-200 text-slate-500"}`}
            >
              <CreditCard className="w-4 h-4" /> Cartão
            </button>
          </div>

          <button
            onClick={handleCheckout}
            disabled={checkoutLoading}
            className="w-full flex items-center justify-center gap-2 bg-emerald-500 text-white font-medium py-3 rounded-xl shadow-md hover:bg-emerald-600 transition-all disabled:opacity-50"
          >
            {checkoutLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
            Pagar agora
          </button>
          {checkoutError && (
            <p className="text-xs text-rose-500 mt-3 text-center">{checkoutError}</p>
          )}

          {pixData && (
            <div className="mt-4 bg-white rounded-2xl border border-emerald-100 p-4 shadow-sm text-center">
              <p className="text-sm font-semibold text-emerald-700 mb-2">Pague com Pix aqui na CDN</p>
              <p className="text-xs text-slate-500 mb-3">Escaneie o QR Code ou copie o código Pix. Esta tela confirmará o pagamento automaticamente.</p>
              {pixData.qr_code_base64 && (
                <img
                  src={`data:image/png;base64,${pixData.qr_code_base64}`}
                  alt="QR Code Pix da consulta"
                  className="w-56 h-56 object-contain mx-auto mb-3"
                />
              )}
              <button
                onClick={async () => {
                  await navigator.clipboard.writeText(pixData.qr_code);
                  setPixCopiado(true);
                  setTimeout(() => setPixCopiado(false), 2000);
                }}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-600"
              >
                {pixCopiado ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {pixCopiado ? "Código Pix copiado" : "Copiar código Pix"}
              </button>
              {pixData.ticket_url && (
                <a href={pixData.ticket_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-xs text-emerald-700 underline">
                  Abrir detalhes do Pix
                </a>
              )}
              <div className="mt-4 flex items-center justify-center gap-2 text-xs text-amber-700">
                <Loader2 className="w-4 h-4 animate-spin" />
                Aguardando confirmação do Mercado Pago...
              </div>
              <p className="mt-2 text-[11px] text-slate-400">Não feche esta página. Assim que o Pix for aprovado, você será levado automaticamente à confirmação da consulta.</p>
            </div>
          )}

          {initPoint && (
            <div className="mt-4 bg-white rounded-2xl border border-emerald-100 p-4 shadow-sm">
              <p className="text-xs font-semibold text-emerald-700 mb-1">Link de pagamento pronto</p>
              <p className="text-[11px] text-slate-500 mb-3">Após pagar, esta tela da CDN verificará a confirmação automaticamente e abrirá o comprovante da consulta. Mantenha esta aba aberta.</p>
              <p className="text-[11px] text-slate-500 break-all mb-3">{initPoint}</p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={copiarCobranca}
                  className="flex items-center gap-1.5 text-xs bg-slate-100 text-slate-700 px-3 py-1.5 rounded-lg font-medium hover:bg-slate-200 transition-all"
                >
                  {copiadoCobranca ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {copiadoCobranca ? "Copiada" : "Copiar mensagem de cobrança"}
                </button>
                <button
                  onClick={abrirWhatsAppCobranca}
                  className="flex items-center gap-1.5 text-xs bg-[#25D366]/10 text-[#1a9c50] px-3 py-1.5 rounded-lg font-medium hover:bg-[#25D366]/20 transition-all"
                >
                  <MessageCircle className="w-3 h-3" /> Abrir no WhatsApp
                </button>
                <a
                  href={initPoint}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-xs bg-emerald-500 text-white px-3 py-1.5 rounded-lg font-medium hover:bg-emerald-600 transition-all"
                >
                  <CreditCard className="w-3 h-3" /> Ir para o pagamento
                </a>
              </div>
            </div>
          )}

          <button onClick={() => setStep(4)} className="mt-3 block w-full text-center text-sm text-slate-500 hover:text-emerald-600 transition-colors">
            Voltar
          </button>
        </div>
      )}
    </div>
  );
}