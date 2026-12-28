import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { CalendarDays, CheckCircle2, Loader2 } from "lucide-react";
import ConsultaLinha from "@/components/consultorio/ConsultaLinha";
import GestaoDisponibilidade from "@/components/GestaoDisponibilidade";
import { toast } from "@/components/ui/use-toast";

const hojeStr = () => new Date().toISOString().split("T")[0];

const FILTROS = [
  { id: "todas", label: "Todas" },
  { id: "pagas", label: "Pagas" },
  { id: "aguardando", label: "Aguardando pagamento" },
];

function semanaAtual() {
  const hoje = new Date();
  const dia = hoje.getDay();
  const segunda = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + (dia === 0 ? -6 : 1 - dia));
  const domingo = new Date(segunda.getFullYear(), segunda.getMonth(), segunda.getDate() + 6);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return { inicio: iso(segunda), fim: iso(domingo) };
}

function formatarDia(data) {
  const hoje = hojeStr();
  const amanha = new Date(Date.now() + 86400000).toISOString().split("T")[0];
  if (data === hoje) return "Hoje";
  if (data === amanha) return "Amanhã";
  const texto = new Date(`${data}T00:00:00`).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export default function MeuConsultorio() {
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");
  const [profissional, setProfissional] = useState(null);
  const [consultas, setConsultas] = useState([]);
  const [filtro, setFiltro] = useState("todas");
  const [aba, setAba] = useState("proximas");
  const [gerando, setGerando] = useState(null);
  const [periodo, setPeriodo] = useState(() => {
    const d = new Date();
    return { ano: d.getFullYear(), mes: d.getMonth(), metade: d.getDate() <= 15 ? 1 : 2 };
  });
  const mudarPeriodo = (passo) => setPeriodo(p => {
    const indice = p.ano * 24 + p.mes * 2 + p.metade - 1 + passo;
    return { ano: Math.floor(indice / 24), mes: Math.floor((indice % 24) / 2), metade: indice % 2 + 1 };
  });
  const resumo = useMemo(() => {
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    const inicio = new Date(periodo.ano, periodo.mes, periodo.metade === 1 ? 1 : 16);
    const fim = new Date(periodo.ano, periodo.mes + 1, 0);
    if (periodo.metade === 1) fim.setDate(15);
    const itens = consultas.filter(c => c.data >= iso(inicio) && c.data <= iso(fim));
    const contar = s => itens.filter(c => c.status === s).length;
    return { inicio: inicio.toLocaleDateString("pt-BR"), fim: fim.toLocaleDateString("pt-BR"),
      total: itens.length, concluidas: contar("CONCLUIDA"), pagas: contar("PAGA"),
      canceladas: contar("CANCELADA"), aguardando: contar("AGUARDANDO_PAGAMENTO") };
  }, [consultas, periodo]);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await base44.functions.invoke("meuConsultorio", {});
        setProfissional(res?.data?.profissional || null);
        setConsultas(res?.data?.consultas || []);
        setErro("");
      } catch (e) {
        setErro(e?.response?.data?.error || "Não foi possível carregar seu consultório.");
      } finally {
        setLoading(false);
      }
    };
    load();
    const handleRealtime = (event) => {
      if (["Consulta", "Pagamento", "Profissional", "*"].includes(event.detail?.entityName)) load();
    };
    window.addEventListener("base44:realtime", handleRealtime);
    return () => window.removeEventListener("base44:realtime", handleRealtime);
  }, []);

  const handleGerarLink = async (consulta) => {
    setGerando(consulta.id);
    try {
      const res = await base44.functions.invoke("gerarLinkMeetConsulta", { consulta_id: consulta.id });
      const link = res?.data?.meet_link;
      if (!link) throw new Error("Não foi possível gerar o link.");
      setConsultas((prev) => prev.map((c) => (c.id === consulta.id ? { ...c, meet_link: link } : c)));
      toast({ title: "Link do Meet gerado" });
    } catch (e) {
      toast({
        title: "Não foi possível gerar o link",
        description: e?.response?.data?.error || e.message,
        variant: "destructive",
      });
    } finally {
      setGerando(null);
    }
  };

  const pagasNaSemana = useMemo(() => {
    const { inicio, fim } = semanaAtual();
    return consultas.filter((c) => c.status === "PAGA" && c.data >= inicio && c.data <= fim).length;
  }, [consultas]);

  const grupos = useMemo(() => {
    const hoje = hojeStr();
    const filtradas = consultas.filter((c) => {
      if (filtro === "pagas") return c.status === "PAGA";
      if (filtro === "aguardando") return c.status === "AGUARDANDO_PAGAMENTO";
      return true;
    });
    const selecionadas = filtradas.filter((c) => (aba === "proximas" ? c.data >= hoje : c.data < hoje));
    selecionadas.sort((a, b) => {
      const chaveA = `${a.data} ${a.horario || ""}`;
      const chaveB = `${b.data} ${b.horario || ""}`;
      return aba === "proximas" ? chaveA.localeCompare(chaveB) : chaveB.localeCompare(chaveA);
    });
    return selecionadas.reduce((acc, c) => {
      const grupo = acc.find((g) => g.data === c.data);
      if (grupo) grupo.itens.push(c);
      else acc.push({ data: c.data, itens: [c] });
      return acc;
    }, []);
  }, [consultas, filtro, aba]);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-teal-500" />
      </div>
    );
  }

  if (erro) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 text-center">
        <p className="text-sm text-slate-500">{erro}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <header className="mb-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-teal-600">Meu Consultório</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-800 mt-1">
            {profissional?.nome_completo || "Seus atendimentos"}
          </h1>
        </header>

        <div className="mb-5"><GestaoDisponibilidade /></div>

        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 mb-5">
          <h2 className="font-semibold text-slate-800">Meus resultados — quinzenal</h2>
          <p className="text-xs text-slate-500 mt-1">Consultas do seu perfil por quinzena do mês.</p>
          <div className="flex items-center justify-between gap-2 my-3">
            <button className="border rounded-lg px-3 py-1 text-sm" onClick={() => mudarPeriodo(-1)}>Anterior</button>
            <span className="text-sm font-medium text-center">{resumo.inicio} a {resumo.fim}</span>
            <button className="border rounded-lg px-3 py-1 text-sm" onClick={() => mudarPeriodo(1)}>Próxima</button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {[
              ["Total de consultas", resumo.total], ["Concluídas", resumo.concluidas],
              ["Pagas", resumo.pagas], ["Aguardando pagamento", resumo.aguardando],
              ["Canceladas", resumo.canceladas]
            ].map(([label, valor]) => <div key={label} className="bg-slate-50 rounded-lg p-3">
              <p className="text-xl font-bold text-teal-700">{valor}</p>
              <p className="text-xs text-slate-600">{label}</p>
            </div>)}
          </div>
        </section>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-teal-50 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="w-5 h-5 text-teal-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800 leading-none">{pagasNaSemana}</p>
            <p className="text-xs text-slate-500 mt-1">consultas pagas nesta semana</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          {FILTROS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFiltro(f.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                filtro === f.id
                  ? "bg-teal-600 text-white shadow-sm"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex gap-1 bg-white border border-slate-100 rounded-xl p-1 mb-5">
          {[
            { id: "proximas", label: "Próximas" },
            { id: "historico", label: "Histórico" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setAba(t.id)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                aba === t.id ? "bg-teal-50 text-teal-700" : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {grupos.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-slate-100">
            <CalendarDays className="w-10 h-10 text-slate-200 mx-auto mb-3" />
            <p className="text-sm text-slate-400">
              {aba === "proximas" ? "Nenhuma consulta por vir." : "Nenhuma consulta no histórico."}
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {grupos.map((grupo) => (
              <section key={grupo.data}>
                <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                  {formatarDia(grupo.data)}
                </h2>
                <div className="space-y-2">
                  {grupo.itens.map((c) => (
                    <ConsultaLinha
                      key={c.id}
                      consulta={c}
                      nutricionista={profissional?.especialidade === "nutricao"}
                      onGerarLink={handleGerarLink}
                      gerando={gerando === c.id}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}