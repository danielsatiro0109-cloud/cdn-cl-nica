import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { UserCog, Loader2, UserPlus, Shield, ShieldOff } from "lucide-react";
import CadastrosPendentes from "@/components/usuarios/CadastrosPendentes";

const roleOptions = [
  { value: "admin", label: "Administrador" },
  { value: "profissional", label: "Profissional" },
  { value: "recepcao", label: "Recepção" },
  { value: "paciente", label: "Paciente" },
];

const roleBadgeColors = {
  admin: "bg-emerald-100 text-emerald-700",
  profissional: "bg-blue-100 text-blue-700",
  recepcao: "bg-amber-100 text-amber-700",
  paciente: "bg-slate-100 text-slate-600",
};

export default function UsuariosPermissoes() {
  const [users, setUsers] = useState([]);
  const [profissionais, setProfissionais] = useState([]);
  const [pacientes, setPacientes] = useState([]);
  const [convidados, setConvidados] = useState([]);
  const [convidando, setConvidando] = useState(null);
  const [conviteEnviado, setConviteEnviado] = useState("");
  const [loading, setLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("recepcao");
  const [inviting, setInviting] = useState(false);
  const [updating, setUpdating] = useState(null);

  const load = () => {
    setLoading(true);
    Promise.all([
      base44.entities.User.list("-created_date"),
      base44.entities.Profissional.list("-created_date"),
      base44.entities.Paciente.list("-created_date"),
    ])
      .then(([u, p, pa]) => { setUsers(u || []); setProfissionais(p || []); setPacientes(pa || []); })
      .catch(() => { setUsers([]); setProfissionais([]); setPacientes([]); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const atualizarUsuario = async (userId, payload) => {
    setUpdating(userId);
    try {
<<<<<<< atual
      const res = await base44.functions.invoke("adminUsuario", { user_id: userId, ...payload });
      if (res?.data?.user) {
        setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, ...res.data.user } : u)));
      }
    } catch (err) {
      window.alert(err?.response?.data?.error || "Não foi possível salvar a alteração de permissão.");
    } finally {
||||||| base
      await base44.entities.User.update(userId, { profissional_id: profId });
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, profissional_id: profId } : u)));
    } catch (err) {} finally {
=======
      await base44.functions.invoke("gerenciarProfissional", { acao: "vincular_usuario", user_id: userId, profissional_id: profId });
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, profissional_id: profId } : u)));
    } catch (err) {
      window.alert("Não foi possível vincular o profissional.");
    } finally {
>>>>>>> fase1
      setUpdating(null);
    }
  };

  const handleProfissionalIdChange = (userId, profId) =>
    atualizarUsuario(userId, { profissional_id: profId });

  const handleRoleChange = (userId, newRole) => atualizarUsuario(userId, { role: newRole });

  const handleToggleAtivo = (user) => atualizarUsuario(user.id, { ativo: !user.ativo });

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setInviting(true);
    const email = inviteEmail.trim();
    try {
      await base44.users.inviteUser(email, inviteRole);
      setInviteEmail("");
      setConviteEnviado(email);
      load();
    } catch (err) {} finally {
      setInviting(false);
    }
  };

  const handleConvidarCadastro = async (email, role) => {
    setConvidando(email);
    try {
      await base44.users.inviteUser(email, role);
      setConvidados((prev) => (prev.includes(email) ? prev : [...prev, email]));
    } catch (err) {} finally {
      setConvidando(null);
    }
  };

  const normalizar = (v) => String(v || "").trim().toLowerCase();
  const emailsUsuarios = users.map((u) => normalizar(u.email));
  const cadastrosPendentes = [
    ...profissionais.filter((p) => p.ativo !== false).map((p) => ({ id: p.id, nome: p.nome_completo, email: normalizar(p.email), role: "profissional" })),
    ...pacientes.map((p) => ({ id: p.id, nome: p.nome_completo, email: normalizar(p.email), role: "paciente" })),
  ].filter(
    (c, i, arr) =>
      c.email &&
      !emailsUsuarios.includes(c.email) &&
      arr.findIndex((x) => x.email === c.email) === i
  );

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <h1 className="font-display text-2xl font-bold text-slate-800 mb-1">Usuários e Permissões</h1>
      <p className="text-sm text-slate-500 mb-6">Gerencie acessos e papéis da equipe.</p>

      {/* Invite */}
      <form onSubmit={handleInvite} className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm mb-6">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-3">
          <UserPlus className="w-4 h-4 text-emerald-500" /> Convidar usuário
        </h2>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="email"
            required
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="email@exemplo.com"
            className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
          />
          <select
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 bg-white"
          >
            {roleOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <button type="submit" disabled={inviting} className="flex items-center justify-center gap-2 bg-emerald-500 text-white text-sm font-medium px-4 py-2 rounded-xl hover:bg-emerald-600 transition-all disabled:opacity-50">
            {inviting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />} Convidar
          </button>
        </div>
        {conviteEnviado && (
          <p className="text-xs text-emerald-600 mt-2">
            Convite enviado para {conviteEnviado}. A pessoa aparece na lista abaixo depois de criar o acesso.
          </p>
        )}
      </form>

      <CadastrosPendentes
        cadastros={cadastrosPendentes}
        convidados={convidados}
        convidando={convidando}
        onConvidar={handleConvidarCadastro}
      />

      {/* User list */}
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-emerald-400" /></div>
      ) : users.length === 0 ? (
        <div className="text-center py-12">
          <UserCog className="w-10 h-10 text-slate-200 mx-auto mb-3" />
          <p className="text-sm text-slate-400">Nenhum usuário encontrado.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {users.map((u) => (
            <div key={u.id} className="bg-white rounded-xl border border-slate-100 p-4 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-bold text-emerald-700">
                      {(u.full_name || u.email || "?").charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">{u.full_name || u.email}</p>
                    <p className="text-xs text-slate-400 truncate">{u.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className={`text-[10px] font-medium px-2 py-1 rounded-full ${u.ativo === false ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"}`}>
                    {u.ativo === false ? "Inativo" : "Ativo"}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-50">
                <select
                  value={u.role || "paciente"}
                  onChange={(e) => handleRoleChange(u.id, e.target.value)}
                  disabled={updating === u.id}
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-400 bg-white disabled:opacity-50"
                >
                  {roleOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                {u.role === "profissional" && (
                  <select
                    value={u.data?.profissional_id || u.profissional_id || ""}
                    onChange={(e) => handleProfissionalIdChange(u.id, e.target.value)}
                    disabled={updating === u.id}
                    className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-400 bg-white disabled:opacity-50"
                  >
                    <option value="">Vincular profissional...</option>
                    {profissionais.map((p) => (
                      <option key={p.id} value={p.id}>{p.nome_completo}</option>
                    ))}
                  </select>
                )}
                <button
                  onClick={() => handleToggleAtivo(u)}
                  disabled={updating === u.id}
                  className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium transition-all disabled:opacity-50 ${
                    u.ativo === false
                      ? "bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                      : "bg-rose-50 text-rose-600 hover:bg-rose-100"
                  }`}
                >
                  {u.ativo === false ? <Shield className="w-3 h-3" /> : <ShieldOff className="w-3 h-3" />}
                  {u.ativo === false ? "Ativar" : "Desativar"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}