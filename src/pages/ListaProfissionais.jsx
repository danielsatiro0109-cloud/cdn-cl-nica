import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { UserPlus, Stethoscope, Loader2, Trash2, Pencil } from "lucide-react";
import ProfissionalCard from "@/components/ProfissionalCard";
import { useUserRole } from "@/hooks/useUserRole";

export default function ListaProfissionais() {
  const { isAdmin } = useUserRole();
  const [profissionais, setProfissionais] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);
  const [aprovando, setAprovando] = useState(null);

  const handleAprovar = async (p) => {
    if (!window.confirm(`Aprovar o cadastro de ${p.nome_completo}? Confira os dados e a chave Pix antes.`)) return;
    setAprovando(p.id);
    try {
      await base44.functions.invoke("gerenciarProfissional", { acao: "aprovar", profissional_id: p.id });
      setProfissionais((prev) => prev.map((x) => (x.id === p.id ? { ...x, ativo: true } : x)));
    } catch (e) {
      window.alert("Não foi possível aprovar este cadastro.");
    } finally {
      setAprovando(null);
    }
  };

  const handleDelete = async (p) => {
    if (!window.confirm(`Excluir o cadastro de ${p.nome_completo}?`)) return;
    setDeleting(p.id);
    try {
      await base44.entities.Profissional.delete(p.id);
      setProfissionais((prev) => prev.filter((x) => x.id !== p.id));
    } catch (e) {
      window.alert("Não foi possível excluir este cadastro.");
    } finally {
      setDeleting(null);
    }
  };

  useEffect(() => {
    base44.entities.Profissional.list("-created_date")
      .then(setProfissionais)
      .catch(() => setProfissionais([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-800">Profissionais</h1>
          <p className="text-sm text-slate-500">{profissionais.length} cadastrados</p>
        </div>
        <Link to="/cadastro-profissional" className="flex items-center gap-2 bg-emerald-500 text-white text-sm font-medium px-4 py-2.5 rounded-xl shadow-md hover:bg-emerald-600 transition-all">
          <UserPlus className="w-4 h-4" /> Novo
        </Link>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-emerald-400" /></div>
      ) : profissionais.length === 0 ? (
        <div className="text-center py-12">
          <Stethoscope className="w-10 h-10 text-slate-200 mx-auto mb-3" />
          <p className="text-sm text-slate-400">Nenhum profissional cadastrado ainda.</p>
          <Link to="/cadastro-profissional" className="text-sm text-emerald-600 mt-2 inline-block font-medium">Cadastrar profissional</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {profissionais.map((p) => (
            <div key={p.id} className="relative">
              <ProfissionalCard profissional={p} />
              {isAdmin && p.ativo === false && (
                <button
                  type="button"
                  onClick={() => handleAprovar(p)}
                  disabled={aprovando === p.id}
                  className="mt-1 w-full rounded-lg bg-amber-100 px-3 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-200 disabled:opacity-50"
                >
                  {aprovando === p.id ? "Aprovando..." : "Pendente: aprovar cadastro"}
                </button>
              )}
              {isAdmin && (
                <Link
                  to={`/profissionais/${p.id}/editar`}
                  title="Editar"
                  className="absolute top-2 right-11 p-1.5 rounded-lg bg-white text-slate-400 shadow-sm hover:bg-emerald-50 hover:text-emerald-600 transition-colors"
                >
                  <Pencil className="w-4 h-4" />
                </Link>
              )}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleDelete(p)}
                  disabled={deleting === p.id}
                  title="Excluir"
                  className="absolute top-2 right-2 p-1.5 rounded-lg bg-white text-slate-400 shadow-sm hover:bg-rose-50 hover:text-rose-600 transition-colors disabled:opacity-50"
                >
                  {deleting === p.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}