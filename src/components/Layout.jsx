import React, { useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import {
  HeartPulse, Home, CalendarDays, Users, Stethoscope, Wallet,
  Receipt, Settings, UserCog, AlertCircle, Menu, X, LogOut, LogIn, Activity, MessageCircle, ChevronUp, FileText,
} from "lucide-react";

const allMenuItems = [
  { to: "/", label: "Início", icon: Home, roles: ["admin", "profissional", "recepcao", "paciente"] },
  { to: "/portal", label: "Meu portal", icon: Activity, roles: ["paciente"] },
  { to: "/consultorio", label: "Meu Consultório", icon: Stethoscope, roles: ["profissional"] },
  { to: "/agenda", label: "Agenda", icon: CalendarDays, roles: ["admin", "recepcao", "profissional"] },
  { to: "/pacientes", label: "Pacientes", icon: Users, roles: ["admin", "recepcao"] },
  { to: "/profissionais", label: "Profissionais", icon: Stethoscope, roles: ["admin", "recepcao"] },
  { to: "/receitas", label: "Receitas", icon: FileText, roles: ["admin", "profissional"] },
  { to: "/mensagens", label: "Mensagens", icon: MessageCircle, roles: ["admin", "recepcao"] },
  { to: "/pagamentos", label: "Pagamentos", icon: Wallet, roles: ["admin", "recepcao"] },
  { to: "/comprovantes", label: "Comprovantes", icon: Receipt, roles: ["admin", "recepcao"] },
  { to: "/configuracoes", label: "Configurações", icon: Settings, roles: ["admin"] },
  { to: "/usuarios", label: "Usuários", icon: UserCog, roles: ["admin"] },
  { to: "/relatorios", label: "Relatórios", icon: Activity, roles: ["admin"] },
  { to: "/pendencias", label: "Pendências", icon: AlertCircle, roles: ["admin"] },
];

const roleLabels = {
  admin: "Administrador",
  profissional: "Profissional",
  recepcao: "Recepção",
  paciente: "Paciente",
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
  const { user, role } = useUserRole();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [professionalMenuOpen, setProfessionalMenuOpen] = useState(false);
  const isProfissional = role === "profissional";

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
          <h1 className="font-display font-bold text-slate-800 leading-none text-sm">PORTAL NUTRICLIN</h1>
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
      {!isProfissional && (
        <aside className="hidden md:flex w-64 flex-shrink-0 bg-white border-r border-slate-100 sticky top-0 h-screen">
          <SidebarContent />
        </aside>
      )}

      {!isProfissional && drawerOpen && (
        <>
          <div className="md:hidden fixed inset-0 z-50 bg-black/30" onClick={() => setDrawerOpen(false)} />
          <aside className="md:hidden fixed top-0 left-0 bottom-0 z-50 w-72 bg-white shadow-xl">
            <SidebarContent />
          </aside>
        </>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-white/90 backdrop-blur-md border-b border-slate-100">
          {!isProfissional ? (
            <button onClick={() => setDrawerOpen(true)} className="p-2 -ml-2 text-slate-600">
              <Menu className="w-5 h-5" />
            </button>
          ) : <div className="w-9" />}
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
              <HeartPulse className="w-4 h-4 text-white" />
            </div>
            <span className="font-display font-bold text-slate-800 text-sm">PORTAL NUTRICLIN</span>
          </div>
          <div className="w-9" />
        </header>

        <main className={`flex-1 ${isProfissional ? "pb-28" : "pb-20 md:pb-0"}`}>
          <Outlet />
        </main>
      </div>

      {isProfissional && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[min(92vw,420px)]">
          {professionalMenuOpen && (
            <nav className="mb-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
              {menuItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setProfessionalMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                      isActive(item.to) ? "bg-emerald-50 text-emerald-700" : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          )}
          <button
            type="button"
            onClick={() => setProfessionalMenuOpen((open) => !open)}
            aria-expanded={professionalMenuOpen}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-900/20 hover:bg-emerald-700 transition-colors"
          >
            <Menu className="h-4 w-4" /> Acessos do profissional
            <ChevronUp className={`h-4 w-4 transition-transform ${professionalMenuOpen ? "rotate-180" : ""}`} />
          </button>
        </div>
      )}
    </div>
  );
}