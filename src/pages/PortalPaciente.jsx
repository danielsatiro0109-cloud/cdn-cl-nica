import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import PrivateImage from "@/components/PrivateImage";
import EscolherProfissional from "@/components/EscolherProfissional";
import StatusBadge from "@/components/StatusBadge";
import { CalendarDays, Clock, Loader2, LogIn, MapPin, Stethoscope, Video, RefreshCw } from "lucide-react";

const formatCurrency = (v) => `R$ ${Number(v || 0).toFixed(2)}`;
const formatDate = (d) => (d ? new Date(d + "T00:00").toLocaleDateString("pt-BR") : "");

export default function PortalPaciente() {
  const [loading, setLoading] = useState(true);
  const [precisaLogin, setPrecisaLogin] = useState(false);
  const [profissional, setProfissional] = useState(null);
  const [temIndicacaoDireta, setTemIndicacaoDireta] = useState(false);
  const [consultas, setConsultas] = useState([]);
  const [erro, setErro] = useState("");
  const [atualizando, setAtualizando] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [escolhendo, setEscolhendo] = useState(false);
  const codigo = new URLSearchParams(window.location.search).get("indicacao");
  const retorno = "/portal" + (codigo ? "?indicacao=" + encodeURIComponent(codigo) : "");

  useEffect(() => {
    const load = async () => {
      try {
        const autenticado = await base44.auth.isAuthenticated();
        if (!autenticado) {
          setPrecisaLogin(true);
          return;
        }
        const res = await base44.functions.invoke("indicacaoPaciente", { acao: "portal", codigo });
        setTemIndicacaoDireta(!!res?.data?.paciente?.profissional_indicacao_id);
        setProfissional(res?.data?.profissional_indicado || res?.data?.profissional || null);
        setConsultas(res?.data?.consultas || []);
        setErro("");
        if (codigo) window.history.replaceState(null, "", "/portal");
      } catch (e) {
        if (e?.response?.status === 401) setPrecisaLogin(true);
        else setErro("Não foi possível carregar o vínculo. Tente novamente.");
      } finally {
        setLoading(false);
        setAtualizando(false);
      }
    };
    load();
    const handleRealtime = (event) => {
      if (["Consulta", "Profissional", "*"].includes(event.detail?.entityName)) load();
    };
    window.addEventListener("base44:realtime", handleRealtime);
    return () => window.removeEventListener("base44:realtime", handleRealtime);
  }, [codigo, refreshKey]);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
      </div>
    );
  }

  if (precisaLogin) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <LogIn className="w-10 h-10 text-slate-300 mx-auto mb-3" />
        <h1 className="font-display text-xl font-bold text-slate-800">Portal do paciente</h1>
        <p className="text-sm text-slate-500 mt-2">
          Entre na sua conta para acompanhar suas consultas.
        </p>
        <Link
          to={"/login?returnTo=" + encodeURIComponent(retorno)}
          className="inline-flex items-center gap-2 mt-5 bg-emerald-500 text-white font-medium px-6 py-3 rounded-xl shadow-md hover:bg-emerald-600 transition-all"
        >
          <LogIn className="w-4 h-4" /> Entrar
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex items-start justify-between gap-3 mb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-800 mb-1">Meu portal</h1>
          <p className="text-sm text-slate-500">Acompanhe suas consultas agendadas e anteriores.</p>
        </div>
        <button
          type="button"
          onClick={() => { setAtualizando(true); setRefreshKey((v) => v + 1); }}
          disabled={atualizando}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${atualizando ? "animate-spin" : ""}`} /> Atualizar
        </button>
      </div>

      {erro && <p className="text-sm text-rose-600 mb-4">{erro}</p>}
      {profissional ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-full overflow-hidden bg-slate-100 flex-shrink-0">
            {profissional.foto_url ? (
              <PrivateImage uri={profissional.foto_url} className="w-full h-full" fittingType="fill" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Stethoscope className="w-5 h-5 text-slate-300" />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wide text-emerald-600 font-medium">Seu profissional</p>
            <p className="font-semibold text-slate-800 text-sm truncate">{profissional.nome_completo}</p>
            <p className="text-xs text-slate-500 capitalize">{profissional.especialidade || "Geral"}</p>
          </div>
        </div>
      ) : (
        <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 mb-6">
          <p className="text-sm text-amber-700">
Você ainda não está vinculado a um profissional. Escolha um profissional abaixo.
          </p>
        </div>
      )}

      {temIndicacaoDireta ? (
        !profissional ? <p className="text-sm text-rose-600 mb-5">Seu vínculo por indicação precisa ser conferido pela clínica.</p> : null
      ) : (!profissional || escolhendo) ? (
        <EscolherProfissional onEscolhido={(p) => { setProfissional(p); setEscolhendo(false); setRefreshKey(v => v + 1); }}
          onCancelar={profissional ? () => setEscolhendo(false) : undefined} />
      ) : (
        <button type="button" onClick={() => setEscolhendo(true)} className="text-sm text-emerald-700 font-medium mb-5">Escolher outro profissional</button>
      )}

      {consultas.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-slate-100">
          <CalendarDays className="w-10 h-10 text-slate-200 mx-auto mb-3" />
          <p className="text-sm text-slate-400">Nenhuma consulta por aqui ainda.</p>
          <Link to="/agendar" className="inline-block mt-4 text-sm font-medium text-emerald-600 hover:underline">
            Agendar consulta
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {consultas.map((c) => (
            <div key={c.id} className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="flex items-center gap-1 text-sm font-bold text-emerald-600">
                      <Clock className="w-3.5 h-3.5" /> {c.horario || "Horário a confirmar"}
                    </span>
                    <span className="text-xs text-slate-400">{formatDate(c.data)}</span>
                  </div>
                  <p className="font-semibold text-slate-800 text-sm">{c.tipo_consulta || "Consulta"}</p>
                  {c.profissional_nome && <p className="text-xs text-slate-500 mt-1">Profissional: {c.profissional_nome}</p>}
                  <div className="flex items-center gap-3 mt-2 flex-wrap">
                    <span className="flex items-center gap-1 text-xs text-slate-500">
                      {c.modalidade === "online" ? <Video className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />}
                      {c.modalidade === "online" ? "Online" : "Presencial"}
                    </span>
                    <span className="text-xs font-medium text-slate-700">{formatCurrency(c.valor)}</span>
                  </div>
                </div>
                <StatusBadge status={c.status} />
              </div>
              {c.anamnese_disponivel && <Link to={"/anamnese?consulta=" + encodeURIComponent(c.id)} className="inline-flex mt-3 mr-3 text-sm font-medium text-emerald-700 underline">Anamnese nutricional{c.anamnese_status === "aguardando_avaliacao" ? " — Em análise" : c.anamnese_status === "concluida" ? " — Concluída" : ""}</Link>}
              {c.status === "PAGA" && c.modalidade === "online" && c.meet_link && (
                <a
                  href={c.meet_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 mt-3 text-xs font-medium text-emerald-600 hover:underline"
                >
                  <Video className="w-3.5 h-3.5" /> Entrar na videochamada
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}