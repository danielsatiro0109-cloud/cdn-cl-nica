import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { UserCog, Loader2, UserPlus, Shield, ShieldOff, Pencil, Trash2 } from "lucide-react";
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
  const [editando, setEditando] = useState(null);
  const [meuId, setMeuId] = useState(null);
  useEffect(() => { base44.auth.me().then(u => setMeuId(u?.id)).catch(() => {}); }, []);

  const excluirUsuario = async (u) => {
    if (!window.confirm(`Excluir o acesso de ${u.full_name || u.email}? O cadastro clínico não será excluído.`)) return;
    setUpdating(u.id);
    try {
      const res = await base44.functions.invoke("adminUsuario", { user_id: u.id, acao: "excluir" });
      if (!res?.data?.ok) throw new Error(res?.data?.error || "Falha ao excluir.");
      setUsers(prev => prev.filter(x => x.id !== u.id));
    } catch (err) { window.alert(err?.response?.data?.error || err.message); }
    finally { setUpdating(null); }
  };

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
      const res = await base44.functions.invoke("adminUsuario", { user_id: userId, ...payload });
      if (!res?.data?.user) throw new Error(res?.data?.error || "Falha ao salvar usuário.");
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, ...res.data.user } : u)));
      return true;
    } catch (err) {
      window.alert(err?.response?.data?.error || err.message || "Não foi possível salvar a alteração de permissão.");
      return false;
    } finally {
      setUpdating(null);
    }
  };

  const nomeUsuario = (u) => {
    const valido = (v) => typeof v === "string" && v.trim() && !v.includes("@");
    const email = String(u.email || "").trim().toLowerCase();
    const cadastro = [...profissionais, ...pacientes].find(p =>
      (u.data?.profissional_id && p.id === u.data.profissional_id) ||
      (u.data?.paciente_id && p.id === u.data.paciente_id) ||
      (email && String(p.email || "").trim().toLowerCase() === email)
    );
    return [u.data?.nome_completo, cadastro?.nome_completo, u.full_name].find(valido) || "";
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
    ...profissionais.map((p) => ({ id: p.id, nome: p.nome_completo, email: normalizar(p.email), role: "profissional" })),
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
                      {(nomeUsuario(u) || "?").charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">{nomeUsuario(u) || "Nome completo não informado"}</p>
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
              <div className="flex flex-wrap gap-2 mt-3">
                <button disabled={updating === u.id} onClick={() => setEditando({ ...u, nome_completo: nomeUsuario(u), role: u.role || "paciente", ativo: u.ativo !== false, profissional_id: u.data?.profissional_id || u.profissional_id || "" })} className="inline-flex items-center gap-1 rounded-lg bg-blue-50 text-blue-700 px-3 py-1.5 text-xs"><Pencil size={14}/> Editar</button>
                <button disabled={updating === u.id || u.id === meuId} onClick={() => excluirUsuario(u)} className="inline-flex items-center gap-1 rounded-lg bg-rose-50 text-rose-700 px-3 py-1.5 text-xs disabled:opacity-40"><Trash2 size={14}/> Excluir</button>
              </div>
            </div>
          ))}
        </div>
      )}
      {editando && <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Editar usuário">
        <form className="bg-white rounded-2xl p-5 w-full max-w-md space-y-3" onSubmit={async e => {
          e.preventDefault();
          const ok = await atualizarUsuario(editando.id, { nome_completo: editando.nome_completo, role: editando.role, ativo: editando.ativo, ...(editando.role === "profissional" ? { profissional_id: editando.profissional_id } : {}) });
          if (ok) setEditando(null);
        }}>
          <h2 className="font-semibold">Editar usuário</h2>
          <label className="block text-sm">Nome completo<input required minLength={3} className="block w-full border rounded-lg p-2" value={editando.nome_completo} onChange={e => setEditando({ ...editando, nome_completo: e.target.value })} /></label>
          <p className="text-sm text-slate-500">E-mail: {editando.email}</p>
          <label className="block text-sm">Papel<select className="block w-full border rounded-lg p-2" value={editando.role} onChange={e => setEditando({ ...editando, role: e.target.value })}>{roleOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
          {editando.role === "profissional" && <label className="block text-sm">Profissional vinculado<select className="block w-full border rounded-lg p-2" value={editando.profissional_id} onChange={e => setEditando({ ...editando, profissional_id: e.target.value })}><option value="">Sem vínculo</option>{profissionais.map(p => <option key={p.id} value={p.id}>{p.nome_completo}</option>)}</select></label>}
          <label className="flex gap-2 text-sm"><input type="checkbox" checked={editando.ativo} onChange={e => setEditando({ ...editando, ativo: e.target.checked })}/> Ativo</label>
          <div className="flex gap-2"><button type="button" onClick={() => setEditando(null)} className="border rounded-lg px-3 py-2">Cancelar</button><button disabled={updating === editando.id} className="bg-emerald-600 text-white rounded-lg px-3 py-2">Salvar</button></div>
        </form>
      </div>}
    </div>
  );
}