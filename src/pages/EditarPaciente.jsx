import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, Loader2 } from "lucide-react";
import PacienteForm from "@/components/PacienteForm";

export default function EditarPaciente() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [paciente, setPaciente] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    base44.entities.Paciente.get(id)
      .then(setPaciente)
      .catch(() => setPaciente(null))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (dados) => {
    setSaving(true);
    setErro("");
    try {
      await base44.entities.Paciente.update(id, dados);
      navigate(`/paciente/${id}`);
    } catch (e) {
      setErro("Não foi possível salvar as alterações. Verifique sua permissão e tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-emerald-400" /></div>;
  }

  if (!paciente) {
    return (
      <div className="text-center py-20">
        <p className="text-slate-400">Paciente não encontrado.</p>
        <Link to="/pacientes" className="text-sm text-emerald-600 mt-2 inline-block">Voltar para lista</Link>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <Link to={`/paciente/${id}`} className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-emerald-600 mb-4 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Voltar para a ficha
      </Link>
      <h1 className="font-display text-2xl font-bold text-slate-800 mb-1">Editar paciente</h1>
      <p className="text-sm text-slate-500 mb-6">{paciente.nome_completo}</p>

      {erro && <p className="text-sm text-rose-600 bg-rose-50 rounded-xl px-4 py-3 mb-4">{erro}</p>}

      <PacienteForm
        initialValues={paciente}
        onSubmit={handleSubmit}
        saving={saving}
        submitLabel="Salvar alterações"
      />
    </div>
  );
}