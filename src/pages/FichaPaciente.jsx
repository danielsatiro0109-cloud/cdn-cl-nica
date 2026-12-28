import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, Phone, Mail, Cake, Target, Loader2, Calendar, Clock, Video, MapPin, MessageCircle, Pencil } from "lucide-react";
import { useUserRole } from "@/hooks/useUserRole";
import PrivateImage from "@/components/PrivateImage";
import StatusBadge from "@/components/StatusBadge";

const objetivoLabels = {
  emagrecimento: "Emagrecimento",
  ganho_massa: "Ganho de massa",
  saude_clinica: "Saúde/Nutrição clínica",
  esportivo: "Esportivo",
};

const calcAge = (birth) => {
  if (!birth) return null;
  const d = new Date(birth + "T00:00");
  const diff = Date.now() - d.getTime();
  return Math.floor(diff / (365.25 * 24 * 3600 * 1000));
};

export default function FichaPaciente() {
  const { id } = useParams();
  const { canSeePacientes, isProfissional } = useUserRole();
  const [paciente, setPaciente] = useState(null);
  const [agendamentos, setAgendamentos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      base44.entities.Paciente.get(id),
      base44.entities.Consulta.filter({ paciente_id: id }, "-data"),
    ])
      .then(([p, ags]) => {
        setPaciente(p);
        setAgendamentos(ags || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-emerald-400" /></div>;
  }

  if (!paciente) {
    return (
      <div className="text-center py-20">
        <p className="text-slate-400">Paciente não encontrado.</p>
        <Link to="/pacientes" className="text-sm text-emerald-600 mt-2 inline-block">Voltar para lista</Link>
      </div>
    );
  }

  const idade = calcAge(paciente.data_nascimento);
  const whatsappLink = `https://wa.me/55${(paciente.telefone || "").replace(/\D/g, "")}`;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex items-center justify-between mb-4">
        <Link to="/pacientes" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-emerald-600 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Pacientes
        </Link>
        {canSeePacientes && (
          <Link
            to={`/paciente/${id}/editar`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg hover:bg-emerald-100 transition-colors"
          >
            <Pencil className="w-4 h-4" /> Editar
          </Link>
        )}
      </div>

      {/* Header card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-full overflow-hidden bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center flex-shrink-0 shadow-md">
            {paciente.foto_url ? (
              <PrivateImage uri={paciente.foto_url} className="w-full h-full" fittingType="fill" />
            ) : (
              <span className="text-xl font-bold text-white">{(paciente.nome_completo || "?")[0].toUpperCase()}</span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-display text-xl font-bold text-slate-800 leading-tight">{paciente.nome_completo}</h1>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-xs text-slate-500">
              {!isProfissional && paciente.telefone && (
                <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {paciente.telefone}</span>
              )}
              {paciente.email && (
                <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {paciente.email}</span>
              )}
              {idade !== null && (
                <span className="flex items-center gap-1"><Cake className="w-3 h-3" /> {idade} anos</span>
              )}
            </div>
          </div>
          {!isProfissional && paciente.telefone && (
            <a href={whatsappLink} target="_blank" rel="noopener noreferrer" className="flex-shrink-0 w-9 h-9 rounded-full bg-[#25D366]/10 flex items-center justify-center hover:bg-[#25D366]/20 transition-all">
              <MessageCircle className="w-4 h-4 text-[#1a9c50]" />
            </a>
          )}
        </div>

        {paciente.objetivo && (
          <div className="mt-4 inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-lg text-xs font-medium">
            <Target className="w-3.5 h-3.5" /> {objetivoLabels[paciente.objetivo] || paciente.objetivo}
          </div>
        )}

        {(paciente.cpf || paciente.rg || paciente.endereco) && (
          <div className="mt-4 pt-4 border-t border-slate-50 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
            {paciente.cpf && (
              <div>
                <p className="text-[11px] text-slate-400">CPF</p>
                <p className="text-sm text-slate-700">{paciente.cpf}</p>
              </div>
            )}
            {paciente.rg && (
              <div>
                <p className="text-[11px] text-slate-400">RG</p>
                <p className="text-sm text-slate-700">{paciente.rg}</p>
              </div>
            )}
            {paciente.endereco && (
              <div className="sm:col-span-2">
                <p className="text-[11px] text-slate-400">Endereço</p>
                <p className="text-sm text-slate-700">{paciente.endereco}</p>
              </div>
            )}
          </div>
        )}

        {paciente.historico && (
          <div className="mt-4 pt-4 border-t border-slate-50">
            <p className="text-xs font-semibold text-slate-700 mb-1">Histórico relevante</p>
            <p className="text-sm text-slate-500 leading-relaxed whitespace-pre-wrap">{paciente.historico}</p>
          </div>
        )}
        {paciente.observacoes && (
          <div className="mt-3">
            <p className="text-xs font-semibold text-slate-700 mb-1">Observações</p>
            <p className="text-sm text-slate-500 leading-relaxed whitespace-pre-wrap">{paciente.observacoes}</p>
          </div>
        )}
      </div>

      {/* Appointment history */}
      <div className="mt-6">
        <h2 className="font-display text-lg font-bold text-slate-800 mb-3 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-emerald-500" /> Histórico de consultas
        </h2>
        {agendamentos.length === 0 ? (
          <div className="text-center py-8 bg-white rounded-2xl border border-slate-100">
            <p className="text-sm text-slate-400">Nenhuma consulta registrada.</p>
            <Link to="/agendar" className="text-sm text-emerald-600 mt-2 inline-block font-medium">Agendar consulta</Link>
          </div>
        ) : (
          <div className="space-y-2">
            {agendamentos.map((a) => (
              <div key={a.id} className="bg-white rounded-xl border border-slate-100 p-3.5 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-800">{new Date(a.data + "T00:00").toLocaleDateString("pt-BR")}</span>
                      <span className="flex items-center gap-1 text-xs text-slate-500"><Clock className="w-3 h-3" /> {a.horario}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{a.tipo_consulta}</p>
                    <span className="flex items-center gap-1 text-xs text-slate-400 mt-0.5 capitalize">
                      {a.modalidade === "online" ? <Video className="w-3 h-3" /> : <MapPin className="w-3 h-3" />}
                      {a.modalidade === "online" ? "Online" : "Presencial"}
                    </span>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}