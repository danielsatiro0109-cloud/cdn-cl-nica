import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import PrivateImage from "@/components/PrivateImage";
import StatusBadge from "@/components/StatusBadge";
import { CalendarDays, Clock, Loader2, LogIn, MapPin, Stethoscope, Video } from "lucide-react";

const formatCurrency = (v) => `R$ ${Number(v || 0).toFixed(2)}`;
const formatDate = (d) => (d ? new Date(d + "T00:00").toLocaleDateString("pt-BR") : "");

export default function PortalPaciente() {
  const [loading, setLoading] = useState(true);
  const [precisaLogin, setPrecisaLogin] = useState(false);
  const [profissional, setProfissional] = useState(null);
  const [consultas, setConsultas] = useState([]);
  const [receituarios, setReceituarios] = useState([]);
  const [erro, setErro] = useState("");
  const codigo = new URLSearchParams(window.location.search).get("indicacao");
  const retorno = "/portal" + (codigo ? "?indicacao=" + encodeURIComponent(codigo) : "");

  useEffect(() => {
    (async () => {
      const codigo = new URLSearchParams(window.location.search).get("indicacao");
      try {
        const autenticado = await base44.auth.isAuthenticated();
        if (!autenticado) {
          setPrecisaLogin(true);
          return;
        }
        const res = await base44.functions.invoke("indicacaoPaciente", { acao: "portal", codigo });
        setProfissional(res?.data?.profissional || null);
        setConsultas(res?.data?.consultas || []);
        const receitas = await base44.functions.invoke("gerenciarReceituario", { acao: "listar" }).catch(() => null);
        setReceituarios(receitas?.data?.receituarios || []);
        if (codigo) window.history.replaceState(null, "", "/portal");
      } catch (e) {
        if (e?.response?.status === 401) setPrecisaLogin(true);
        else setErro("Não foi possível carregar o vínculo. Tente novamente.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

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
      <h1 className="font-display text-2xl font-bold text-slate-800 mb-1">Meu portal</h1>
      <p className="text-sm text-slate-500 mb-5">Acompanhe suas consultas.</p>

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
            Você ainda não está vinculado a um profissional. Use o link de indicação enviado pela clínica.
          </p>
        </div>
      )}

      {receituarios.length > 0 && <section className="mb-6"><h2 className="font-display text-lg font-bold text-slate-800 mb-3">Meus receituários</h2><div className="space-y-2">{receituarios.map((r)=><div key={r.id} className="bg-white rounded-xl border border-slate-100 p-4 flex items-center justify-between gap-3"><div><p className="text-sm font-semibold text-slate-800">{r.profissional_nome}</p><p className="text-xs text-slate-500">{r.tipo === "fitoterapico" ? "Fitoterápico" : "Planta in natura"} · {r.status}</p></div><button onClick={async()=>{try{const res=await base44.functions.invoke("gerenciarReceituario",{acao:"obter_link_paciente",receituario_id:r.id});if(res?.data?.signed_url)window.open(res.data.signed_url,"_blank","noopener,noreferrer");}catch(e){setErro("Documento ainda indisponível.");}}} className="text-xs bg-emerald-600 text-white px-3 py-2 rounded-lg">Abrir PDF</button></div>)}</div></section>}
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
                  <div className="flex items-center gap-2 mb-1">
                    <span className="flex items-center gap-1 text-sm font-bold text-emerald-600">
                      <Clock className="w-3.5 h-3.5" /> {c.horario}
                    </span>
                    <span className="text-xs text-slate-400">{formatDate(c.data)}</span>
                  </div>
                  <p className="font-semibold text-slate-800 text-sm">{c.tipo_consulta}</p>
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
              {c.status === "PAGA" && c.meet_link && (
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