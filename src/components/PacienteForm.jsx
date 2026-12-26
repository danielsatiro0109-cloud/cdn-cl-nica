import React, { useState } from "react";
import { Loader2, Save } from "lucide-react";
import PhotoUpload from "@/components/PhotoUpload";

const objetivoOptions = [
  { value: "emagrecimento", label: "Emagrecimento" },
  { value: "ganho_massa", label: "Ganho de massa" },
  { value: "saude_clinica", label: "Saúde/Nutrição clínica" },
  { value: "esportivo", label: "Esportivo" },
];

const formInicial = {
  nome_completo: "",
  foto_url: "",
  telefone: "",
  email: "",
  cpf: "",
  rg: "",
  endereco: "",
  data_nascimento: "",
  objetivo: "emagrecimento",
  alergias: "",
  medicamentos: "",
  observacoes: "",
  historico: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400";

const mergeInicial = (valores) => {
  if (!valores) return formInicial;
  return Object.keys(formInicial).reduce((acc, campo) => {
    acc[campo] = valores[campo] ?? formInicial[campo];
    return acc;
  }, {});
};

export default function PacienteForm({ onSubmit, submitLabel = "Salvar paciente", saving = false, initialValues }) {
  const [form, setForm] = useState(() => mergeInicial(initialValues));
  const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(form);
      }}
      className="space-y-4"
    >
      <PhotoUpload value={form.foto_url} onChange={(url) => setField("foto_url", url)} label="Foto do paciente" />

      <div>
        <label className="text-sm font-medium text-slate-700 mb-1.5 block">Nome completo *</label>
        <input
          required
          value={form.nome_completo}
          onChange={(e) => setField("nome_completo", e.target.value)}
          className={inputClass}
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
          <label className="text-sm font-medium text-slate-700 mb-1.5 block">CPF</label>
          <input
            value={form.cpf}
            onChange={(e) => setField("cpf", e.target.value)}
            className={inputClass}
            placeholder="000.000.000-00"
          />
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1.5 block">RG</label>
          <input
            value={form.rg}
            onChange={(e) => setField("rg", e.target.value)}
            className={inputClass}
            placeholder="00.000.000-0"
          />
        </div>
      </div>

      <div>
        <label className="text-sm font-medium text-slate-700 mb-1.5 block">Endereço</label>
        <input
          value={form.endereco}
          onChange={(e) => setField("endereco", e.target.value)}
          className={inputClass}
          placeholder="Rua, número, bairro, cidade"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1.5 block">Data de nascimento</label>
          <input
            type="date"
            value={form.data_nascimento}
            onChange={(e) => setField("data_nascimento", e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1.5 block">Objetivo</label>
          <select
            value={form.objetivo}
            onChange={(e) => setField("objetivo", e.target.value)}
            className={`${inputClass} bg-white`}
          >
            {objetivoOptions.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1.5 block">Alergias</label>
          <input
            value={form.alergias}
            onChange={(e) => setField("alergias", e.target.value)}
            className={inputClass}
            placeholder="Glúten, lactose, frutos do mar..."
          />
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1.5 block">Medicamentos em uso</label>
          <input
            value={form.medicamentos}
            onChange={(e) => setField("medicamentos", e.target.value)}
            className={inputClass}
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
          className={`${inputClass} resize-none`}
          placeholder="Condições de saúde, restrições alimentares..."
        />
      </div>

      <div>
        <label className="text-sm font-medium text-slate-700 mb-1.5 block">Observações</label>
        <textarea
          value={form.observacoes}
          onChange={(e) => setField("observacoes", e.target.value)}
          rows={2}
          className={`${inputClass} resize-none`}
          placeholder="Notas adicionais"
        />
      </div>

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