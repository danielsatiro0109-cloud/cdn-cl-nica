import React, { useState } from "react";
import { Loader2, Save } from "lucide-react";
import PhotoUpload from "@/components/PhotoUpload";
import PdfUpload from "@/components/PdfUpload";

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

const formInicial = {
  nome_completo: "",
  foto_url: "",
  especialidade: "geral",
  bio: "",
  rg: "",
  cpf: "",
  endereco: "",
  whatsapp: "",
  email: "",
  chave_pix: "",
  valor_consulta: "",
  documentos: [],
};

const inputClass =
  "w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400";

export default function ProfissionalForm({ onSubmit, submitLabel = "Salvar profissional", saving = false }) {
  const [form, setForm] = useState(formInicial);
  const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(form);
      }}
      className="space-y-4"
    >
      <PhotoUpload value={form.foto_url} onChange={(url) => setField("foto_url", url)} label="Foto do profissional" />

      <div>
        <label className="text-sm font-medium text-slate-700 mb-1.5 block">Nome completo *</label>
        <input
          required
          value={form.nome_completo}
          onChange={(e) => setField("nome_completo", e.target.value)}
          className={inputClass}
          placeholder="Nome do profissional"
        />
      </div>

      <div>
        <label className="text-sm font-medium text-slate-700 mb-1.5 block">Especialidade</label>
        <select
          value={form.especialidade}
          onChange={(e) => setField("especialidade", e.target.value)}
          className={`${inputClass} bg-white`}
        >
          {especialidadeOptions.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-sm font-medium text-slate-700 mb-1.5 block">Descrição do profissional</label>
        <textarea
          value={form.bio}
          onChange={(e) => setField("bio", e.target.value)}
          rows={3}
          className={`${inputClass} resize-none`}
          placeholder="Formação, experiência e áreas de atuação..."
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1.5 block">RG</label>
          <input
            value={form.rg}
            onChange={(e) => setField("rg", e.target.value)}
            className={inputClass}
            placeholder="00.000.000-0"
          />
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1.5 block">CPF</label>
          <input
            value={form.cpf}
            onChange={(e) => setField("cpf", e.target.value)}
            className={inputClass}
            placeholder="000.000.000-00"
          />
        </div>
      </div>

      <div>
        <label className="text-sm font-medium text-slate-700 mb-1.5 block">Endereço</label>
        <textarea
          value={form.endereco}
          onChange={(e) => setField("endereco", e.target.value)}
          rows={2}
          className={`${inputClass} resize-none`}
          placeholder="Rua, número, bairro, cidade - UF, CEP"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1.5 block">WhatsApp</label>
          <input
            value={form.whatsapp}
            onChange={(e) => setField("whatsapp", e.target.value)}
            className={inputClass}
            placeholder="(11) 99999-9999"
          />
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1.5 block">E-mail</label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setField("email", e.target.value)}
            className={inputClass}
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
            className={inputClass}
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
            className={inputClass}
            placeholder="150.00"
          />
        </div>
      </div>

      <PdfUpload value={form.documentos} onChange={(docs) => setField("documentos", docs)} />

      <button
        type="submit"
        disabled={saving}
        className="w-full flex items-center justify-center gap-2 bg-emerald-500 text-white font-medium py-3 rounded-xl shadow-md hover:bg-emerald-600 transition-all disabled:opacity-50"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        {submitLabel}
      </button>
    </form>
  );
}