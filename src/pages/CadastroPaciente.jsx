import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, Check } from "lucide-react";
import PacienteForm from "@/components/PacienteForm";
import ConviteLinkCard from "@/components/ConviteLinkCard";
import { LINK_CADASTRO_PACIENTE } from "@/lib/appLinks";

export default function CadastroPaciente() {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [erro, setErro] = useState("");

  const handleSubmit = async (dados) => {
    setSaving(true);
    setErro("");
    try {
      const created = await base44.entities.Paciente.create(dados);
      setSuccess(true);
      setTimeout(() => navigate(`/paciente/${created.id}`), 1200);
    } catch (e) {
      setErro("Não foi possível salvar o paciente. Tente novamente.");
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
        <h2 className="font-display text-xl font-bold text-slate-800">Paciente cadastrado!</h2>
        <p className="text-sm text-slate-500 mt-1">Redirecionando para a ficha...</p>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <Link to="/pacientes" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-emerald-600 mb-4 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Voltar
      </Link>
      <h1 className="font-display text-2xl font-bold text-slate-800 mb-1">Cadastrar paciente</h1>
      <p className="text-sm text-slate-500 mb-6">Preencha os dados do paciente.</p>

      <div className="mb-6">
        <ConviteLinkCard
          link={LINK_CADASTRO_PACIENTE}
          titulo="Link e QR Code de cadastro de paciente"
          descricao="Compartilhe com o paciente para ele mesmo preencher os dados."
          whatsappTexto="Olá! Cadastre seus dados na PROCLÍNICA VIRTUAL:"
        />
      </div>

      {erro && <p className="text-sm text-rose-600 bg-rose-50 rounded-xl px-4 py-3 mb-4">{erro}</p>}

      <PacienteForm onSubmit={handleSubmit} saving={saving} />
    </div>
  );
}