import React from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { HeartPulse, Home, CalendarPlus, Users, CalendarDays, Stethoscope } from "lucide-react";

const navItems = [
  { to: "/", label: "Início", icon: Home },
  { to: "/agendar", label: "Agendar", icon: CalendarPlus },
  { to: "/agenda", label: "Agenda", icon: CalendarDays },
  { to: "/pacientes", label: "Pacientes", icon: Users },
  { to: "/profissionais", label: "Doutores", icon: Stethoscope },
];

export default function Layout() {
  const location = useLocation();
  const isActive = (path) => location.pathname === path || (path !== "/" && location.pathname.startsWith(path));

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-emerald-50/30 via-white to-teal-50/20">
      {/* Desktop top nav */}
      <header className="hidden md:flex sticky top-0 z-40 items-center justify-between px-6 py-3 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md">
            <HeartPulse className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-display font-bold text-slate-800 leading-none">PROCLÍNICA VIRTUAL</h1>
            <p className="text-[10px] text-slate-400 tracking-wide">CLÍNICA MULTIPROFISSIONAL</p>
          </div>
        </Link>
        <nav className="flex items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                  isActive(item.to)
                    ? "bg-emerald-500 text-white shadow-sm"
                    : "text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      {/* Main content */}
      <main className="flex-1 pb-20 md:pb-0">
        <Outlet />
      </main>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around bg-white/90 backdrop-blur-md border-t border-slate-100 px-2 py-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-lg transition-colors ${
                isActive(item.to) ? "text-emerald-600" : "text-slate-400"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}