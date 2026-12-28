import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { FileText, Plus, Loader2, Clock, CheckCircle2, AlertCircle, X } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import ReceitaForm from "@/components/receitas/ReceitaForm";

const tipoLabels = {
  formula_manipulada: "Fórmula manipulada",
  fitoterapico: "Fitoterápico",
};

const formatarData = (data) => {
  const partes = String(data || "").split("-");
  if (partes.length !== 3) return data || "";
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
};

export default function Receitas() {
  const { user } = useAuth();
  const [profissional, setProfissional] = useState(null);
  const [receitas, setReceitas] = useState([]);
  const [pacientes, setPacientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formAberto, setFormAberto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [erro, setErro] = useState("");

  const profissionalId = user?.data?.profissional_id || user?.profissional_id || "";

  const carregar = async () => {
    setLoading(true);
    try {
      const lista = await base44.entities.Receita.filter({}, "-created_date", 100);
      setReceitas(Array.isArray(lista) ? lista : lista?.items || []);
    } catch (e) {
      setReceitas([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregar();
    if (profissionalId) {
      base44.entities.Profissional.get(profissionalId)
        .then(setProfissional)
        .catch(() => setProfissional(null));
    }
  }, [profissionalId]);

  const ehNutricionista = profissional?.especialidade === "nutricao";

  const abrirForm = async () => {
    setFormAberto(true);
    setErro("");
    if (!pacientes.length) {
      const lista = await base44.entities.Paciente
        .filter({}, "nome_completo", 200)
        .catch(() => null);
      setPacientes(Array.isArray(lista) ? lista : lista?.items || []);
    }
  };

  const handleCriar = async (dados) => {
    setSaving(true);
    setErro("");
    try {
      const res = await base44.functions.invoke("salvarReceita", { acao: "criar", ...dados });
      if (res?.data?.receita) {
        setFormAberto(false);
        carregar();
      }
    } catch (e) {
      setErro(e?.response?.data?.error || "Não foi possível emitir a receita.");
    } finally {
      setSaving(false);
    }
  };

  const registroInicial = receitas[0]?.profissional_registro || "";

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex items-start justify-between gap-3 mb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-800">Receitas</h1>
          <p className="text-sm text-slate-500">Fórmulas manipuladas e fitoterápicos.</p>
        </div>
        {ehNutricionista && !formAberto && (
          <button
            onClick={abrirForm}
            className="flex items-center gap-2 bg-emerald-500 text-white text-sm font-medium px-4 py-2.5 rounded-xl shadow-md hover:bg-emerald-600 transition-all flex-shrink-0"
          >
            <Plus className="w-4 h-4" /> Nova
          </button>
        )}
      </div>

      {!ehNutricionista && (
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-100 rounded-2xl p-4 text-xs text-amber-800 mb-5">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>Somente nutricionista pode prescrever fórmulas manipuladas e fitoterápicos.</span>
        </div>
      )}

      {formAberto && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-slate-800">Nova receita</h2>
            <button onClick={() => setFormAberto(false)} className="p-1 text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          </div>
          {erro && <p className="text-xs text-rose-600 bg-rose-50 rounded-xl px-3 py-2 mb-2">{erro}</p>}
          <ReceitaForm
            pacientes={pacientes}
            registroInicial={registroInicial}
            onSubmit={handleCriar}
            saving={saving}
          />
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-emerald-400" /></div>
      ) : receitas.length === 0 ? (
        <div className="text-center py-12">
          <FileText className="w-10 h-10 text-slate-200 mx-auto mb-3" />
          <p className="text-sm text-slate-400">Nenhuma receita emitida ainda.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {receitas.map((r) => (
            <Link
              key={r.id}
              to={`/receita/${r.id}`}
              className="block bg-white rounded-2xl border border-slate-100 p-4 shadow-sm hover:border-emerald-200 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-800 truncate">{r.paciente_nome}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {tipoLabels[r.tipo] || r.tipo} • {formatarData(r.data)}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{r.codigo}</p>
                </div>
                <span
                  className={`flex items-center gap-1 text-[10px] font-medium px-2 py-1 rounded-full flex-shrink-0 ${
                    r.status === "assinada"
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {r.status === "assinada" ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                  {r.status === "assinada" ? "Assinada" : "Aguardando assinatura"}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}