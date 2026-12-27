import React, { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, Check, HeartPulse } from "lucide-react";
import PacienteForm from "@/components/PacienteForm";

export default function SejaPaciente() {
  const [params] = useSearchParams();
  const codigo = params.get("indicacao");
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [erro, setErro] = useState("");

  // Links antigos também passam pela tela de convite, preservando o código.
  if (codigo) return <Navigate replace to={`/indicacao/${encodeURIComponent(codigo)}`} />;

  const handleSubmit = async (dados) => {
    setSaving(true);
    setErro("");
    try {
      await base44.functions.invoke("cadastroPacientePublico", dados);
      setSuccess(true);
    } catch (e) {
      setErro(e?.response?.data?.error || e?.data?.error || "Não foi possível enviar o cadastro. Tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-emerald-600 mb-5 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Início
        </Link>

        <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 px-6 py-7 mb-6 shadow-lg">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
              <HeartPulse className="w-5 h-5 text-white" />
            </div>
            <span className="text-white/90 font-display font-bold tracking-wide text-sm">CDN-CLÍNICA VIRTUAL</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-white">Cadastro do Paciente</h1>
          <p className="text-white/80 text-sm mt-1.5 leading-relaxed">
            Preencha seus dados para receber o atendimento da nossa equipe.
          </p>
        </div>

        {success ? (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-6 py-12 text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
              <Check className="w-8 h-8 text-emerald-600" />
            </div>
            <h2 className="font-display text-xl font-bold text-slate-800">Cadastro enviado!</h2>
            <p className="text-sm text-slate-500 mt-1">Nossa equipe vai revisar seus dados.</p>
            <p className="text-sm text-slate-500 mt-3">
              Crie seu acesso com este mesmo e-mail para entrar em Usuários do app e acompanhar suas consultas.
            </p>
            <Link to="/register" className="inline-block mt-4 text-sm font-medium text-emerald-600 hover:underline">
              Criar acesso
            </Link>
            <div>
              <Link to="/agendar" className="inline-block mt-2 text-sm font-medium text-emerald-600 hover:underline">
                Agendar consulta
              </Link>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            {erro && <p className="text-sm text-rose-600 bg-rose-50 rounded-xl px-4 py-3 mb-4">{erro}</p>}
            <PacienteForm onSubmit={handleSubmit} saving={saving} submitLabel="Enviar cadastro" />
          </div>
        )}
      </div>
    </div>
  );
}