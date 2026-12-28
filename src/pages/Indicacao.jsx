import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import PrivateImage from "@/components/PrivateImage";
import { AlertCircle, ArrowRight, Loader2, LogIn, Stethoscope, UserPlus } from "lucide-react";

export default function Indicacao() {
  const { codigo } = useParams();
  const [profissional, setProfissional] = useState(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");
  const [logado, setLogado] = useState(false);

  useEffect(() => {
    base44.functions
      .invoke("indicacaoPaciente", { acao: "info", codigo })
      .then((res) => {
        if (res?.data?.profissional) setProfissional(res.data.profissional);
        else setErro("Convite não encontrado.");
      })
      .catch(() => setErro("Convite não encontrado."))
      .finally(() => setLoading(false));
    base44.auth.isAuthenticated().then(setLogado).catch(() => {});
  }, [codigo]);

  const destino = `/portal?indicacao=${encodeURIComponent(codigo)}`;
  const linkCadastro = `/seja-paciente?indicacao=${encodeURIComponent(codigo)}`;
  const linkLogin = `/login?returnTo=${encodeURIComponent(destino)}`;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50/40 via-white to-teal-50/30 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <span className="font-display font-bold text-slate-800 tracking-wide">CDN-CLÍNICA VIRTUAL</span>
        </div>

        {erro ? (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-8 text-center">
            <AlertCircle className="w-10 h-10 text-rose-400 mx-auto mb-3" />
            <h1 className="font-display text-lg font-bold text-slate-800">Convite não encontrado</h1>
            <p className="text-sm text-slate-500 mt-2">Peça um novo link ao seu profissional.</p>
            <Link to="/" className="inline-block mt-5 text-sm font-medium text-emerald-600 hover:underline">
              Ir para a página inicial
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 sm:p-8">
            <p className="text-xs font-medium text-emerald-600 uppercase tracking-wide text-center">
              Convite de
            </p>
            <div className="flex flex-col items-center mt-3 mb-5">
              <div className="w-20 h-20 rounded-full overflow-hidden bg-slate-100 mb-3">
                {profissional?.foto_url ? (
                  <PrivateImage uri={profissional.foto_url} className="w-full h-full" fittingType="fill" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Stethoscope className="w-8 h-8 text-slate-300" />
                  </div>
                )}
              </div>
              <h1 className="font-display text-xl font-bold text-slate-800 text-center">
                {profissional?.nome_completo}
              </h1>
              <p className="text-sm text-emerald-600 capitalize mt-0.5">{profissional?.especialidade || "Geral"}</p>
              {profissional?.bio && (
                <p className="text-xs text-slate-500 text-center mt-3 leading-relaxed">{profissional.bio}</p>
              )}
            </div>

            <p className="text-sm text-slate-600 text-center leading-relaxed mb-6">
              Crie sua conta no portal para acompanhar suas consultas com este profissional.
            </p>

            {logado ? (
              <Link
                to={destino}
                className="flex items-center justify-center gap-2 w-full bg-emerald-500 text-white font-medium py-3 rounded-xl shadow-md hover:bg-emerald-600 transition-all"
              >
                Acessar meu portal <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <div className="space-y-3">
                <Link
                  to={linkCadastro}
                  className="flex items-center justify-center gap-2 w-full bg-emerald-500 text-white font-medium py-3 rounded-xl shadow-md hover:bg-emerald-600 transition-all"
                >
                  <UserPlus className="w-4 h-4" /> Fazer cadastro de paciente
                </Link>
                <Link
                  to={linkLogin}
                  className="flex items-center justify-center gap-2 w-full border border-slate-200 text-slate-600 font-medium py-3 rounded-xl hover:bg-slate-50 transition-all"
                >
                  <LogIn className="w-4 h-4" /> Já tenho conta
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}