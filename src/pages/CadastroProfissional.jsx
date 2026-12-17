import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, Check } from "lucide-react";
import ProfissionalForm from "@/components/ProfissionalForm";
import ConviteProfissionalCard from "@/components/ConviteProfissionalCard";

export default function CadastroProfissional() {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [erro, setErro] = useState("");

  const handleSubmit = async (dados) => {
    setSaving(true);
    setErro("");
    try {
      await base44.functions.invoke("cadastroProfissionalPublico", dados);
      setSuccess(true);
      setTimeout(() => navigate("/profissionais"), 1200);
    } catch (e) {
      setErro("Não foi possível salvar o profissional. Tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-xl mx-auto px-6 py-16 text-center">
        <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
          <Check className="w-8 h-8 text-emerald-600" />
        </div>
        <h2 className="font-display text-xl font-bold text-slate-800">Profissional cadastrado!</h2>
        <p className="text-sm text-slate-500 mt-1">Redirecionando...</p>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <Link to="/profissionais" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-emerald-600 mb-4 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Voltar
      </Link>
      <h1 className="font-display text-2xl font-bold text-slate-800 mb-1">Cadastrar profissional</h1>
      <p className="text-sm text-slate-500 mb-6">Registre o perfil do profissional.</p>

      <div className="mb-6">
        <ConviteProfissionalCard />
      </div>

      {erro && <p className="text-sm text-rose-600 bg-rose-50 rounded-xl px-4 py-3 mb-4">{erro}</p>}

      <ProfissionalForm onSubmit={handleSubmit} saving={saving} />
    </div>
  );
}