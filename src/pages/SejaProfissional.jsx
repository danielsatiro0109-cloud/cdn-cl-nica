import React, { useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, Check, HeartPulse, UserPlus } from "lucide-react";
import ProfissionalForm from "@/components/ProfissionalForm";

export default function SejaProfissional() {
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [erro, setErro] = useState("");

  const handleSubmit = async (dados) => {
    setSaving(true);
    setErro("");
    try {
      await base44.functions.invoke("cadastroProfissionalPublico", dados);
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
          <h1 className="font-display text-2xl font-bold text-white">Cadastro do Profissional</h1>
          <p className="text-white/80 text-sm mt-1.5 leading-relaxed">
            Preencha seus dados para fazer parte da equipe da CDN-CLÍNICA VIRTUAL.
          </p>
        </div>

        {success ? (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-6 py-12 text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
              <Check className="w-8 h-8 text-emerald-600" />
            </div>
            <h2 className="font-display text-xl font-bold text-slate-800">Cadastro enviado!</h2>
            <p className="text-sm text-slate-500 mt-1">Nossa equipe vai revisar os dados e ativar o perfil.</p>
            <p className="text-sm text-slate-500 mt-3">
              Crie seu acesso com este mesmo e-mail para entrar em Usuários do app com o papel de profissional.
            </p>
            <Link to="/register" className="inline-block mt-4 text-sm font-medium text-emerald-600 hover:underline">
              Criar acesso
            </Link>
            <div>
              <Link to="/" className="inline-block mt-2 text-sm font-medium text-emerald-600 hover:underline">
                Voltar ao início
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <div className="flex items-center gap-2 mb-4">
                <UserPlus className="w-4 h-4 text-emerald-600" />
                <h2 className="font-display text-sm font-bold text-slate-800">Dados do profissional</h2>
              </div>
              {erro && <p className="text-sm text-rose-600 bg-rose-50 rounded-xl px-4 py-3 mb-4">{erro}</p>}
              <ProfissionalForm onSubmit={handleSubmit} saving={saving} submitLabel="Enviar cadastro" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}