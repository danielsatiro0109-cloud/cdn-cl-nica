import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Search, UserPlus, Users, Phone, Loader2, ChevronRight, Trash2 } from "lucide-react";
import PrivateImage from "@/components/PrivateImage";
import { useUserRole } from "@/hooks/useUserRole";

const objetivoLabels = {
  emagrecimento: "Emagrecimento",
  ganho_massa: "Ganho de massa",
  saude_clinica: "Saúde clínica",
  esportivo: "Esportivo",
};

export default function ListaPacientes() {
  const { isAdmin, isProfissional } = useUserRole();
  const [pacientes, setPacientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deleting, setDeleting] = useState(null);

  const handleDelete = async (p) => {
    if (!window.confirm(`Excluir o cadastro de ${p.nome_completo}?`)) return;
    setDeleting(p.id);
    try {
      await base44.entities.Paciente.delete(p.id);
      setPacientes((prev) => prev.filter((x) => x.id !== p.id));
    } catch (e) {
      window.alert("Não foi possível excluir este cadastro.");
    } finally {
      setDeleting(null);
    }
  };

  useEffect(() => {
    const load = () => base44.entities.Paciente.list("-created_date")
      .then(setPacientes)
      .catch(() => setPacientes([]))
      .finally(() => setLoading(false));
    load();
    const handleRealtime = (event) => {
      if (["Paciente", "*"].includes(event.detail?.entityName)) load();
    };
    window.addEventListener("base44:realtime", handleRealtime);
    return () => window.removeEventListener("base44:realtime", handleRealtime);
  }, []);

  const filtered = pacientes.filter((p) =>
    !search || (p.nome_completo || "").toLowerCase().includes(search.toLowerCase()) || (!isProfissional && (p.telefone || "").includes(search))
  );

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-800">Pacientes</h1>
          <p className="text-sm text-slate-500">{pacientes.length} cadastrados</p>
        </div>
        <Link to="/cadastro" className="flex items-center gap-2 bg-emerald-500 text-white text-sm font-medium px-4 py-2.5 rounded-xl shadow-md hover:bg-emerald-600 transition-all">
          <UserPlus className="w-4 h-4" /> Novo
        </Link>
      </div>

      <div className="relative mb-5">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={isProfissional ? "Buscar por nome..." : "Buscar por nome ou telefone..."}
          className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 bg-white"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-emerald-400" /></div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12">
          <Users className="w-10 h-10 text-slate-200 mx-auto mb-3" />
          <p className="text-sm text-slate-400">{search ? "Nenhum paciente encontrado." : "Nenhum paciente cadastrado ainda."}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="flex items-center gap-2 bg-white rounded-2xl border border-slate-100 p-4 shadow-sm hover:border-emerald-200 hover:shadow-md transition-all"
            >
              <Link to={`/paciente/${p.id}`} className="flex items-center gap-3 flex-1 min-w-0">
                <div className="w-10 h-10 rounded-full overflow-hidden bg-emerald-50 flex items-center justify-center flex-shrink-0">
                  {p.foto_url ? (
                    <PrivateImage uri={p.foto_url} className="w-full h-full" fittingType="fill" />
                  ) : (
                    <span className="text-sm font-bold text-emerald-600">{(p.nome_completo || "?")[0].toUpperCase()}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-slate-800 text-sm truncate">{p.nome_completo}</h3>
                  <div className="flex items-center gap-3 mt-0.5">
                    {!isProfissional && p.telefone && (
                      <span className="flex items-center gap-1 text-xs text-slate-400">
                        <Phone className="w-3 h-3" /> {p.telefone}
                      </span>
                    )}
                    {p.objetivo && (
                      <span className="text-xs text-slate-400">{objetivoLabels[p.objetivo] || p.objetivo}</span>
                    )}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300 flex-shrink-0" />
              </Link>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleDelete(p)}
                  disabled={deleting === p.id}
                  title="Excluir"
                  className="p-2 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors disabled:opacity-50 flex-shrink-0"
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