import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, Save, Loader2, Check } from "lucide-react";
import PhotoUpload from "@/components/PhotoUpload";

const objetivoOptions = [
  { value: "emagrecimento", label: "Emagrecimento" },
  { value: "ganho_massa", label: "Ganho de massa" },
  { value: "saude_clinica", label: "Saúde/Nutrição clínica" },
  { value: "esportivo", label: "Esportivo" },
];

export default function CadastroPaciente() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    nome_completo: "",
    foto_url: "",
    telefone: "",
    email: "",
    data_nascimento: "",
    objetivo: "emagrecimento",
    alergias: "",
    medicamentos: "",
    observacoes: "",
    historico: "",
  });
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await base44.entities.Paciente.create(form);
      setSuccess(true);
      setTimeout(() => navigate(`/paciente/${created.id}`), 1200);
    } catch (err) {} finally {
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

      <form onSubmit={handleSubmit} className="space-y-4">
        <PhotoUpload value={form.foto_url} onChange={(url) => setField("foto_url", url)} label="Foto do paciente" />
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1.5 block">Nome completo *</label>
          <input
            required
            value={form.nome_completo}
            onChange={(e) => setField("nome_completo", e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
            placeholder="Nome do paciente"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">Telefone/WhatsApp *</label>
            <input
              required
              value={form.telefone}
              onChange={(e) => setField("telefone", e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
              placeholder="(11) 99999-9999"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">E-mail</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setField("email", e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
              placeholder="email@exemplo.com"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">Data de nascimento</label>
            <input
              type="date"
              value={form.data_nascimento}
              onChange={(e) => setField("data_nascimento", e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">Objetivo</label>
            <select
              value={form.objetivo}
              onChange={(e) => setField("objetivo", e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 bg-white"
            >
              {objetivoOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">Alergias</label>
            <input
              value={form.alergias}
              onChange={(e) => setField("alergias", e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
              placeholder="Glúten, lactose, frutos do mar..."
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">Medicamentos em uso</label>
            <input
              value={form.medicamentos}
              onChange={(e) => setField("medicamentos", e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
              placeholder="Liste os medicamentos atuais"
            />
          </div>
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1.5 block">Histórico relevante</label>
          <textarea
            value={form.historico}
            onChange={(e) => setField("historico", e.target.value)}
            rows={3}
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 resize-none"
            placeholder="Condições de saúde, restrições alimentares..."
          />
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1.5 block">Observações</label>
          <textarea
            value={form.observacoes}
            onChange={(e) => setField("observacoes", e.target.value)}
            rows={2}
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 resize-none"
            placeholder="Notas adicionais sobre o paciente"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 bg-emerald-500 text-white font-medium py-3 rounded-xl shadow-md hover:bg-emerald-600 transition-all disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Salvar paciente
        </button>
      </form>
    </div>
  );
}