import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, Save, Loader2, Check } from "lucide-react";
import PhotoUpload from "@/components/PhotoUpload";

const especialidadeOptions = [
  { value: "geral", label: "Geral" },
  { value: "nutricao", label: "Nutrição" },
  { value: "psicologia", label: "Psicologia" },
  { value: "fisioterapia", label: "Fisioterapia" },
  { value: "medicina", label: "Medicina" },
  { value: "odontologia", label: "Odontologia" },
  { value: "enfermagem", label: "Enfermagem" },
  { value: "fonoaudiologia", label: "Fonoaudiologia" },
  { value: "emagrecimento", label: "Emagrecimento" },
  { value: "ganho_massa", label: "Ganho de massa" },
  { value: "saude_clinica", label: "Saúde clínica" },
  { value: "esportivo", label: "Esportivo" },
];

export default function CadastroProfissional() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    nome_completo: "",
    foto_url: "",
    especialidade: "geral",
    bio: "",
    whatsapp: "",
    email: "",
    chave_pix: "",
    valor_consulta: "",
    ativo: true,
  });
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await base44.entities.Profissional.create(form);
      setSuccess(true);
      setTimeout(() => navigate("/profissionais"), 1200);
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

      <form onSubmit={handleSubmit} className="space-y-4">
        <PhotoUpload value={form.foto_url} onChange={(url) => setField("foto_url", url)} label="Foto do profissional" />
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1.5 block">Nome completo *</label>
          <input
            required
            value={form.nome_completo}
            onChange={(e) => setField("nome_completo", e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
            placeholder="Nome do profissional"
          />
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1.5 block">Especialidade</label>
          <select
            value={form.especialidade}
            onChange={(e) => setField("especialidade", e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 bg-white"
          >
            {especialidadeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1.5 block">Biografia</label>
          <textarea
            value={form.bio}
            onChange={(e) => setField("bio", e.target.value)}
            rows={3}
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 resize-none"
            placeholder="Breve descrição da formação e experiência..."
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">WhatsApp</label>
            <input
              value={form.whatsapp}
              onChange={(e) => setField("whatsapp", e.target.value)}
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
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">Chave Pix</label>
            <input
              value={form.chave_pix}
              onChange={(e) => setField("chave_pix", e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
              placeholder="email, CPF, telefone ou aleatória"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">Valor da consulta (R$)</label>
            <input
              type="number"
              step="0.01"
              value={form.valor_consulta}
              onChange={(e) => setField("valor_consulta", Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
              placeholder="150.00"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 bg-emerald-500 text-white font-medium py-3 rounded-xl shadow-md hover:bg-emerald-600 transition-all disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Salvar profissional
        </button>
      </form>
    </div>
  );
}