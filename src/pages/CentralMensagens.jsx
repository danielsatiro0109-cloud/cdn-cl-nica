import React, { useState, useEffect, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2, CreditCard, CheckCircle2, Clock } from "lucide-react";
import MensagemItem from "@/components/mensagens/MensagemItem";
import {
  textoPagamento,
  textoConfirmacao,
  textoLembrete,
  dataHoje,
  dataAmanha,
} from "@/lib/mensagensWhatsApp";

export default function CentralMensagens() {
  const [consultas, setConsultas] = useState([]);
  const [pagamentos, setPagamentos] = useState({});
  const [comprovantes, setComprovantes] = useState({});
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await base44.entities.Consulta.filter(
        { status: { $in: ["AGUARDANDO_PAGAMENTO", "PAGA"] } },
        { sort: "data", limit: 200 }
      );
      const lista = res?.items || [];
      setConsultas(lista);

      const ids = lista.map((c) => c.id);
      if (ids.length) {
        const [pags, comps] = await Promise.all([
          base44.entities.Pagamento.filter({ consulta_id: { $in: ids } }, { limit: 200 }).catch(() => null),
          base44.entities.ComprovanteConsulta.filter({ consulta_id: { $in: ids } }, { limit: 200 }).catch(() => null),
        ]);
        const mapaPag = {};
        (pags?.items || []).forEach((p) => {
          if (p.init_point) mapaPag[p.consulta_id] = p.init_point;
        });
        const mapaComp = {};
        (comps?.items || []).forEach((c) => {
          mapaComp[c.consulta_id] = c.codigo_unico;
        });
        setPagamentos(mapaPag);
        setComprovantes(mapaComp);
      }
    } catch (e) {
      setConsultas([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const handleRealtime = (event) => {
      if (["Consulta", "Pagamento", "ComprovanteConsulta", "MensagemWhatsApp", "*"].includes(event.detail?.entityName)) load();
    };
    window.addEventListener("base44:realtime", handleRealtime);
    return () => window.removeEventListener("base44:realtime", handleRealtime);
  }, [load]);

  const garantirMeet = async (consulta) => {
    if (consulta.meet_link) return consulta;
    try {
      const res = await base44.functions.invoke("gerarLinkMeetConsulta", { consulta_id: consulta.id });
      const link = res?.data?.meet_link;
      if (link) {
        const atualizada = { ...consulta, meet_link: link };
        setConsultas((prev) => prev.map((c) => (c.id === consulta.id ? atualizada : c)));
        return atualizada;
      }
    } catch (e) {}
    return consulta;
  };

  const garantirLinkPagamento = async (consulta) => {
    if (pagamentos[consulta.id]) return pagamentos[consulta.id];
    try {
      const res = await base44.functions.invoke("createMercadoPagoPreference", {
        consulta_id: consulta.id,
        metodo: "pix",
      });
      const link = res?.data?.init_point;
      if (link) setPagamentos((prev) => ({ ...prev, [consulta.id]: link }));
      return link || "";
    } catch (e) {
      return "";
    }
  };

  const marcarEnviada = async (consulta, campo) => {
    await base44.entities.Consulta.update(consulta.id, { [campo]: true });
    setConsultas((prev) => prev.map((c) => (c.id === consulta.id ? { ...c, [campo]: true } : c)));
  };

  const hoje = dataHoje();
  const amanha = dataAmanha();

  const pagamento = consultas.filter((c) => c.status === "AGUARDANDO_PAGAMENTO" && !c.mensagem_pagamento_enviada);
  const confirmacao = consultas.filter((c) => c.status === "PAGA" && !c.mensagem_confirmacao_enviada);
  const lembretes = consultas
    .filter((c) => c.status === "PAGA" && !c.lembrete_enviado && (c.data === hoje || c.data === amanha))
    .sort((a, b) => `${a.data}${a.horario}`.localeCompare(`${b.data}${b.horario}`));

  const blocos = [
    {
      chave: "pagamento",
      titulo: "Links de pagamento a enviar",
      emoji: "💳",
      icone: CreditCard,
      itens: pagamento,
      vazio: "Nenhum link de pagamento pendente.",
      render: (c) => (
        <MensagemItem
          key={c.id}
          consulta={c}
          texto={textoPagamento(c, pagamentos[c.id])}
          gerarTexto={async () => textoPagamento(c, await garantirLinkPagamento(c))}
          onMarcarEnviada={(consulta) => marcarEnviada(consulta, "mensagem_pagamento_enviada")}
        />
      ),
    },
    {
      chave: "confirmacao",
      titulo: "Confirmações a enviar",
      emoji: "✅",
      icone: CheckCircle2,
      itens: confirmacao,
      vazio: "Nenhuma confirmação pendente.",
      render: (c) => (
        <MensagemItem
          key={c.id}
          consulta={c}
          texto={textoConfirmacao(c, comprovantes[c.id])}
          gerarTexto={async () => textoConfirmacao(await garantirMeet(c), comprovantes[c.id])}
          onMarcarEnviada={(consulta) => marcarEnviada(consulta, "mensagem_confirmacao_enviada")}
        />
      ),
    },
    {
      chave: "lembrete",
      titulo: "Lembretes de hoje e amanhã",
      emoji: "⏰",
      icone: Clock,
      itens: lembretes,
      vazio: "Nenhum lembrete pendente para hoje ou amanhã.",
      render: (c) => (
        <MensagemItem
          key={c.id}
          consulta={c}
          texto={textoLembrete(c)}
          gerarTexto={async () => textoLembrete(await garantirMeet(c))}
          onMarcarEnviada={(consulta) => marcarEnviada(consulta, "lembrete_enviado")}
        />
      ),
    },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <h1 className="font-display text-2xl font-bold text-slate-800 mb-1">Central de Mensagens</h1>
      <p className="text-sm text-slate-500 mb-6">
        Mensagens prontas para enviar pelo WhatsApp. Copie ou abra direto na conversa do paciente.
      </p>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-emerald-400" /></div>
      ) : (
        <div className="space-y-8">
          {blocos.map((bloco) => {
            const Icone = bloco.icone;
            return (
              <section key={bloco.chave}>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-3">
                  <Icone className="w-4 h-4 text-emerald-500" />
                  <span>{bloco.emoji} {bloco.titulo}</span>
                  <span className="ml-auto text-xs font-medium text-slate-400">{bloco.itens.length}</span>
                </h2>
                {bloco.itens.length === 0 ? (
                  <p className="text-xs text-slate-400 bg-white border border-slate-100 rounded-2xl px-4 py-3">
                    {bloco.vazio}
                  </p>
                ) : (
                  <div className="space-y-2">{bloco.itens.map((c) => bloco.render(c))}</div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}