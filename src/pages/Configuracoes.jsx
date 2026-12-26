import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { Settings, Loader2, Plus, Save, Trash2, Edit3, Bell, MessageCircle, Clock, AlertCircle } from "lucide-react";

const modalidadeOptions = [
  { value: "ambos", label: "Presencial e Online" },
  { value: "presencial", label: "Presencial" },
  { value: "online", label: "Online" },
];

const emptyForm = { nome: "", descricao: "", duracao_minutos: 60, valor: "", modalidade: "ambos", ativo: true };

export default function Configuracoes() {
  const [servicos, setServicos] = useState([]);
  const [profissionais, setProfissionais] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    base44.entities.Servico.list("-created_date")
      .then(setServicos)
      .catch(() => setServicos([]))
      .finally(() => setLoading(false));
    base44.entities.Profissional.list("-created_date")
      .then(setProfissionais)
      .catch(() => setProfissionais([]));
  };

  useEffect(() => { load(); }, []);

  const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = { ...form, valor: Number(form.valor), duracao_minutos: Number(form.duracao_minutos) };
      if (editingId) {
        await base44.entities.Servico.update(editingId, data);
      } else {
        await base44.entities.Servico.create(data);
      }
      setForm(emptyForm);
      setEditingId(null);
      load();
    } catch (err) {} finally {
      setSaving(false);
    }
  };

  const handleEdit = (s) => {
    setForm({ nome: s.nome, descricao: s.descricao || "", duracao_minutos: s.duracao_minutos || 60, valor: s.valor || "", modalidade: s.modalidade || "ambos", ativo: s.ativo !== false });
    setEditingId(s.id);
  };

  const handleDelete = async (id) => {
    if (!confirm("Remover este serviço?")) return;
    await base44.entities.Servico.delete(id);
    load();
  };

  const handleCancel = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const semWhatsapp = profissionais.filter((p) => !String(p.whatsapp || "").trim());
  const semValor = servicos.filter((s) => !Number(s.valor));

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <h1 className="font-display text-2xl font-bold text-slate-800 mb-1">Configurações</h1>
      <p className="text-sm text-slate-500 mb-6">Serviços, valores e configurações da clínica.</p>

      {/* Serviços */}
      <section className="mb-8">
        <h2 className="font-display text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <Settings className="w-4 h-4 text-emerald-500" /> Serviços e valores
        </h2>

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-3 mb-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Nome do serviço *</label>
              <input required value={form.nome} onChange={(e) => setField("nome", e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400" placeholder="Consulta de retorno" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Valor (R$) *</label>
              <input required type="number" step="0.01" value={form.valor} onChange={(e) => setField("valor", e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400" placeholder="150.00" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Duração (min)</label>
              <input type="number" value={form.duracao_minutos} onChange={(e) => setField("duracao_minutos", e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Modalidade</label>
              <select value={form.modalidade} onChange={(e) => setField("modalidade", e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 bg-white">
                {modalidadeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">Descrição</label>
            <textarea value={form.descricao} onChange={(e) => setField("descricao", e.target.value)} rows={2} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 resize-none" placeholder="Descrição opcional..." />
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={saving} className="flex-1 flex items-center justify-center gap-2 bg-emerald-500 text-white text-sm font-medium py-2.5 rounded-xl hover:bg-emerald-600 transition-all disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : editingId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {editingId ? "Salvar alterações" : "Adicionar serviço"}
            </button>
            {editingId && (
              <button type="button" onClick={handleCancel} className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-500 text-sm hover:bg-slate-50 transition-all">
                Cancelar
              </button>
            )}
          </div>
        </form>

        {loading ? (
          <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-emerald-400" /></div>
        ) : servicos.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-6">Nenhum serviço cadastrado.</p>
        ) : (
          <div className="space-y-2">
            {servicos.map((s) => (
              <div key={s.id} className="bg-white rounded-xl border border-slate-100 p-4 shadow-sm flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-slate-800 text-sm">{s.nome}</h3>
                  <p className="text-xs text-slate-500">{s.duracao_minutos || 60} min • R$ {Number(s.valor || 0).toFixed(2)}</p>
                </div>
                <div className="flex gap-1 flex-shrink-0">
                  <button onClick={() => handleEdit(s)} className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all">
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => handleDelete(s.id)} className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Dados pendentes */}
      {(semWhatsapp.length > 0 || semValor.length > 0) && (
        <section className="mb-8">
          <h2 className="font-display text-lg font-bold text-slate-800 mb-3 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-500" /> Dados pendentes
          </h2>
          <div className="space-y-2">
            {semWhatsapp.map((p) => (
              <div key={p.id} className="bg-amber-50 border border-amber-100 rounded-2xl p-4 text-xs text-amber-800 leading-relaxed">
                <strong>{p.nome_completo}</strong> está sem WhatsApp cadastrado — as mensagens e o contato com o paciente dependem disso.
                <Link to={`/profissionais/${p.id}/editar`} className="block mt-1 font-medium text-amber-900 underline">
                  Completar cadastro do profissional
                </Link>
              </div>
            ))}
            {semValor.map((s) => (
              <div key={s.id} className="bg-amber-50 border border-amber-100 rounded-2xl p-4 text-xs text-amber-800 leading-relaxed">
                O serviço <strong>{s.nome}</strong> está sem valor — a cobrança e o link de pagamento dependem disso.
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Notificações e lembretes */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-slate-800 mb-3">Notificações e lembretes</h2>

        <div className="flex items-start gap-3 bg-white rounded-2xl border border-slate-100 p-4 shadow-sm">
          <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center flex-shrink-0">
            <MessageCircle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-slate-800 text-sm">Notificações WhatsApp</h3>
            <p className="text-xs text-slate-500 mt-0.5">Mensagens prontas na Central de Mensagens para copiar e enviar manualmente.</p>
          </div>
        </div>

        <div className="flex items-start gap-3 bg-white rounded-2xl border border-slate-100 p-4 shadow-sm">
          <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center flex-shrink-0">
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-slate-800 text-sm">Lembretes de consulta</h3>
            <p className="text-xs text-slate-500 mt-0.5">Consultas de hoje e amanhã aparecem na Central de Mensagens.</p>
          </div>
        </div>
      </section>
    </div>
  );
}