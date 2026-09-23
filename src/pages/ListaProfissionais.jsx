import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { UserPlus, Stethoscope, Loader2 } from "lucide-react";
import ProfissionalCard from "@/components/ProfissionalCard";

export default function ListaProfissionais() {
  const [profissionais, setProfissionais] = useState([]);
  const [loading, setLoading] = useState(true);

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
          <h1 className="font-display text-2xl font-bold text-slate-800">Doutores/Nutricionistas</h1>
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
            <ProfissionalCard key={p.id} profissional={p} />
          ))}
        </div>
      )}
    </div>
  );
}