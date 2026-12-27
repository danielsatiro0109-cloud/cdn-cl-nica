import React, { useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import {
  HeartPulse, Home, CalendarDays, Users, Stethoscope, Wallet,
  Receipt, Settings, UserCog, AlertCircle, Menu, X, LogOut, LogIn, Activity, MessageCircle,
} from "lucide-react";

const allMenuItems = [
  { to: "/", label: "Início", icon: Home, roles: ["admin", "profissional", "recepcao", "paciente"] },
  { to: "/portal", label: "Meu portal", icon: Activity, roles: ["paciente"] },
  { to: "/consultorio", label: "Meu Consultório", icon: Stethoscope, roles: ["profissional"] },
  { to: "/agenda", label: "Agenda", icon: CalendarDays, roles: ["admin", "recepcao", "profissional"] },
  { to: "/pacientes", label: "Pacientes", icon: Users, roles: ["admin", "recepcao"] },
  { to: "/profissionais", label: "Profissionais", icon: Stethoscope, roles: ["admin", "recepcao"] },
  { to: "/mensagens", label: "Mensagens", icon: MessageCircle, roles: ["admin", "recepcao"] },
  { to: "/pagamentos", label: "Pagamentos", icon: Wallet, roles: ["admin", "recepcao"] },
  { to: "/comprovantes", label: "Comprovantes", icon: Receipt, roles: ["admin", "recepcao"] },
  { to: "/configuracoes", label: "Configurações", icon: Settings, roles: ["admin"] },
  { to: "/usuarios", label: "Usuários", icon: UserCog, roles: ["admin"] },
  { to: "/pendencias", label: "Pendências", icon: AlertCircle, roles: ["admin"] },
];

const roleLabels = {
  admin: "Administrador",
  profissional: "Profissional",
  recepcao: "Recepção",
  paciente: "Paciente",
  inativo: "Desativado",
};

const roleBadgeColors = {
  admin: "bg-emerald-100 text-emerald-700",
  profissional: "bg-blue-100 text-blue-700",
  recepcao: "bg-amber-100 text-amber-700",
  paciente: "bg-slate-100 text-slate-600",
};

export default function Layout() {
  const location = useLocation();
  const { logout } = useAuth();
  const { user, role, ativo } = useUserRole();
  const desativado = Boolean(user) && (role === "inativo" || ativo === false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const menuItems = allMenuItems.filter((item) => item.roles.includes(role));
  const isActive = (path) => location.pathname === path || (path !== "/" && location.pathname.startsWith(path));

  const handleLogout = () => logout();

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2.5 px-5 py-5 border-b border-slate-100">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md flex-shrink-0">
          <HeartPulse className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="font-display font-bold text-slate-800 leading-none text-sm">CDN-CLÍNICA</h1>
          <p className="text-[9px] text-slate-400 tracking-wide">VIRTUAL</p>
        </div>
        <button onClick={() => setDrawerOpen(false)} className="ml-auto md:hidden p-1 text-slate-400">
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setDrawerOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive(item.to)
                  ? "bg-emerald-500 text-white shadow-sm"
                  : "text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"
              }`}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-100 px-4 py-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
            <span className="text-sm font-bold text-emerald-700">
              {(user?.full_name || user?.email || "V").charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-700 truncate">{user?.full_name || user?.email || "Visitante"}</p>
            {user && (
              <span className={`inline-block text-[10px] font-medium px-2 py-0.5 rounded-full ${roleBadgeColors[role] || ""}`}>
                {roleLabels[role] || role}
              </span>
            )}
          </div>
        </div>
        {user ? (
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 w-full px-3 py-2 rounded-xl text-sm text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors"
          >
            <LogOut className="w-4 h-4" /> Sair
          </button>
        ) : (
          <Link
            to="/login"
            className="flex items-center gap-2 w-full px-3 py-2 rounded-xl text-sm font-medium text-emerald-600 hover:bg-emerald-50 transition-colors"
          >
            <LogIn className="w-4 h-4" /> Entrar
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-emerald-50/30 via-white to-teal-50/20">
      <aside className="hidden md:flex w-64 flex-shrink-0 bg-white border-r border-slate-100 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {drawerOpen && (
        <>
          <div className="md:hidden fixed inset-0 z-50 bg-black/30" onClick={() => setDrawerOpen(false)} />
          <aside className="md:hidden fixed top-0 left-0 bottom-0 z-50 w-72 bg-white shadow-xl">
            <SidebarContent />
          </aside>
        </>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-white/90 backdrop-blur-md border-b border-slate-100">
          <button onClick={() => setDrawerOpen(true)} className="p-2 -ml-2 text-slate-600">
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
              <HeartPulse className="w-4 h-4 text-white" />
            </div>
            <span className="font-display font-bold text-slate-800 text-sm">CDN-CLÍNICA VIRTUAL</span>
          </div>
          <div className="w-9" />
        </header>

        <main className="flex-1 pb-20 md:pb-0">
          {desativado ? (
            <div className="max-w-md mx-auto px-4 py-16 text-center">
              <AlertCircle className="w-8 h-8 mx-auto mb-3 text-rose-500" />
              <h2 className="font-display text-lg font-bold text-slate-800 mb-1">Acesso desativado</h2>
              <p className="text-sm text-slate-500 mb-4">Fale com o administrador da clínica.</p>
              <button onClick={handleLogout} className="text-sm font-medium text-emerald-600">Sair</button>
            </div>
          ) : (
            <Outlet />
          )}
        </main>
      </div>
    </div>
  );
}