import React, { useState } from "react";
import { Plus, Trash2, Loader2, Save } from "lucide-react";

const itemVazio = { nome: "", concentracao: "", forma: "", quantidade: "", posologia: "" };

const inputClass =
  "w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400";

const hoje = () => new Date().toISOString().split("T")[0];

export default function ReceitaForm({ pacientes, registroInicial = "", onSubmit, saving = false }) {
  const [form, setForm] = useState({
    paciente_id: "",
    tipo: "formula_manipulada",
    data: hoje(),
    profissional_registro: registroInicial,
    orientacoes: "",
    itens: [{ ...itemVazio }],
  });
  const [erro, setErro] = useState("");

  const setField = (campo, valor) => setForm((prev) => ({ ...prev, [campo]: valor }));

  const setItem = (indice, campo, valor) =>
    setForm((prev) => ({
      ...prev,
      itens: prev.itens.map((item, i) => (i === indice ? { ...item, [campo]: valor } : item)),
    }));

  const adicionarItem = () => setForm((prev) => ({ ...prev, itens: [...prev.itens, { ...itemVazio }] }));

  const removerItem = (indice) =>
    setForm((prev) => ({ ...prev, itens: prev.itens.filter((_, i) => i !== indice) }));

  const handleSubmit = (e) => {
    e.preventDefault();
    setErro("");
    if (!form.paciente_id) {
      setErro("Selecione o paciente.");
      return;
    }
    if (!form.profissional_registro.trim()) {
      setErro("Informe o seu registro no CRN.");
      return;
    }
    if (!form.itens.some((item) => item.nome.trim())) {
      setErro("Adicione pelo menos um item à prescrição.");
      return;
    }
    onSubmit({ ...form, itens: form.itens.filter((item) => item.nome.trim()) });
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-medium text-slate-600 mb-1 block">Paciente *</label>
          <select
            required
            value={form.paciente_id}
            onChange={(e) => setField("paciente_id", e.target.value)}
            className={`${inputClass} bg-white`}
          >
            <option value="">Selecione o paciente...</option>
            {pacientes.map((p) => (
              <option key={p.id} value={p.id}>{p.nome_completo}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-slate-600 mb-1 block">Tipo de prescrição</label>
          <select
            value={form.tipo}
            onChange={(e) => setField("tipo", e.target.value)}
            className={`${inputClass} bg-white`}
          >
            <option value="formula_manipulada">Fórmula manipulada</option>
            <option value="fitoterapico">Fitoterápico</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-slate-600 mb-1 block">Data</label>
          <input type="date" value={form.data} onChange={(e) => setField("data", e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className="text-xs font-medium text-slate-600 mb-1 block">Seu CRN *</label>
          <input
            value={form.profissional_registro}
            onChange={(e) => setField("profissional_registro", e.target.value)}
            className={inputClass}
            placeholder="CRN-0 000000"
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-medium text-slate-600">Itens prescritos *</label>
          <button
            type="button"
            onClick={adicionarItem}
            className="flex items-center gap-1 text-xs font-medium text-emerald-600 hover:text-emerald-700"
          >
            <Plus className="w-3.5 h-3.5" /> Adicionar item
          </button>
        </div>
        <div className="space-y-3">
          {form.itens.map((item, indice) => (
            <div key={indice} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3 space-y-2">
              <div className="flex items-center gap-2">
                <input
                  value={item.nome}
                  onChange={(e) => setItem(indice, "nome", e.target.value)}
                  className={inputClass}
                  placeholder="Fórmula ou fitoterápico"
                />
                {form.itens.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removerItem(indice)}
                    className="p-2 text-slate-400 hover:text-rose-600"
                    title="Remover item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  value={item.concentracao}
                  onChange={(e) => setItem(indice, "concentracao", e.target.value)}
                  className={inputClass}
                  placeholder="Concentração / apresentação"
                />
                <input
                  value={item.forma}
                  onChange={(e) => setItem(indice, "forma", e.target.value)}
                  className={inputClass}
                  placeholder="Forma farmacêutica (cápsula, tintura...)"
                />
                <input
                  value={item.quantidade}
                  onChange={(e) => setItem(indice, "quantidade", e.target.value)}
                  className={inputClass}
                  placeholder="Quantidade (ex.: 60 cápsulas)"
                />
                <input
                  value={item.posologia}
                  onChange={(e) => setItem(indice, "posologia", e.target.value)}
                  className={inputClass}
                  placeholder="Posologia (ex.: 1 cápsula 2x ao dia)"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-slate-600 mb-1 block">Orientações</label>
        <textarea
          value={form.orientacoes}
          onChange={(e) => setField("orientacoes", e.target.value)}
          rows={3}
          className={`${inputClass} resize-none`}
          placeholder="Cuidados, horários e observações para o paciente"
        />
      </div>

      {erro && <p className="text-xs text-rose-600 bg-rose-50 rounded-xl px-3 py-2">{erro}</p>}

      <button
        type="submit"
        disabled={saving}
        className="w-full flex items-center justify-center gap-2 bg-emerald-500 text-white text-sm font-medium py-2.5 rounded-xl hover:bg-emerald-600 transition-all disabled:opacity-50"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        Emitir receita
      </button>
    </form>
  );
}