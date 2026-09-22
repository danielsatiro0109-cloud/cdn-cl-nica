import React, { useState, useEffect, useRef, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, MessageCircle, Sparkles, Leaf, Trash2, Loader2 } from "lucide-react";
import MessageBubble from "@/components/agents/MessageBubble";
import ChatInput from "@/components/agents/ChatInput";

const AGENT_NAME = "nutriclin_atendente";

export default function Atendimento() {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [creating, setCreating] = useState(false);
  const [isResponding, setIsResponding] = useState(false);
  const messagesEndRef = useRef(null);

  const loadConversations = useCallback(async () => {
    try {
      const list = await base44.agents.listConversations({ agent_name: AGENT_NAME });
      setConversations(list || []);
    } catch (e) {
      setConversations([]);
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      return;
    }
    setMessages([]);
    setIsResponding(true);
    let unsub = () => {};
    try {
      unsub = base44.agents.subscribeToConversation(activeId, (data) => {
        setMessages(data.messages || []);
        const last = (data.messages || [])[data.messages.length - 1];
        setIsResponding(last?.role === "assistant" && !last?.content);
      });
    } catch (e) {
      setIsResponding(false);
    }
    base44.agents.getConversation(activeId).then((conv) => {
      setMessages(conv.messages || []);
      const last = (conv.messages || [])[conv.messages.length - 1];
      setIsResponding(last?.role === "assistant" && !last?.content);
    }).catch(() => setIsResponding(false));
    return () => unsub();
  }, [activeId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleNewConversation = async () => {
    setCreating(true);
    try {
      const conv = await base44.agents.createConversation({
        agent_name: AGENT_NAME,
        metadata: { name: "Novo atendimento", description: "Atendimento NUTRICLIN" },
      });
      setConversations((prev) => [conv, ...prev]);
      setActiveId(conv.id);
    } catch (e) {
      // ignore
    } finally {
      setCreating(false);
    }
  };

  const handleSend = async (text) => {
    let convId = activeId;
    let conv = conversations.find((c) => c.id === convId);
    if (!convId) {
      try {
        conv = await base44.agents.createConversation({
          agent_name: AGENT_NAME,
          metadata: { name: text.slice(0, 40) || "Novo atendimento", description: "Atendimento NUTRICLIN" },
        });
        convId = conv.id;
        setConversations((prev) => [conv, ...prev]);
        setActiveId(convId);
      } catch (e) {
        return;
      }
    }
    setIsResponding(true);
    try {
      const updated = await base44.agents.addMessage(conv, { role: "user", content: text });
      setMessages(updated.messages || []);
      const name = text.slice(0, 40);
      base44.agents.updateConversation(convId, { metadata: { name, description: "Atendimento NUTRICLIN" } }).catch(() => {});
      setConversations((prev) => prev.map((c) => (c.id === convId ? { ...c, metadata: { ...c.metadata, name } } : c)));
    } catch (e) {
      setIsResponding(false);
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    try {
      await base44.agents.deleteConversation?.(id);
    } catch { /* may not exist */ }
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeId === id) setActiveId(null);
  };

  return (
    <div className="flex h-[calc(100vh-56px)] md:h-[calc(100vh-57px)] bg-gradient-to-br from-emerald-50/40 via-white to-teal-50/30">
      {/* Sidebar */}
      <aside className="hidden md:flex w-72 flex-col border-r border-slate-100 bg-white/70 backdrop-blur-sm">
        <div className="p-5 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md">
              <Leaf className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-display font-bold text-slate-800 leading-tight">NUTRICLIN</h1>
              <p className="text-xs text-slate-400">Atendimento virtual</p>
            </div>
          </div>
        </div>
        <div className="p-3">
          <button
            onClick={handleNewConversation}
            disabled={creating}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white py-2.5 text-sm font-medium shadow-md hover:shadow-lg transition-all disabled:opacity-60"
          >
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Novo atendimento
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-1">
          {loadingList ? (
            <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-emerald-400" /></div>
          ) : conversations.length === 0 ? (
            <p className="text-center text-xs text-slate-400 py-8 px-4">Nenhuma conversa ainda. Inicie um novo atendimento.</p>
          ) : (
            conversations.map((c) => (
              <div
                key={c.id}
                onClick={() => setActiveId(c.id)}
                className={`group flex items-center gap-2.5 rounded-xl px-3 py-2.5 cursor-pointer transition-colors ${
                  activeId === c.id ? "bg-emerald-50 text-emerald-800" : "hover:bg-slate-50 text-slate-600"
                }`}
              >
                <MessageCircle className={`w-4 h-4 flex-shrink-0 ${activeId === c.id ? "text-emerald-500" : "text-slate-300"}`} />
                <span className="flex-1 text-sm truncate">{c.metadata?.name || "Atendimento"}</span>
                <button onClick={(e) => handleDelete(c.id, e)} className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-rose-500 transition-all">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Main chat */}
      <main className="flex-1 flex flex-col">
        {/* Mobile header */}
        <header className="md:hidden flex items-center justify-between p-4 border-b border-slate-100 bg-white/70 backdrop-blur-sm">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md">
              <Leaf className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="font-display font-bold text-slate-800 text-sm leading-tight">NUTRICLIN</h1>
              <p className="text-[10px] text-slate-400">Atendimento virtual</p>
            </div>
          </div>
          <button onClick={handleNewConversation} disabled={creating} className="w-9 h-9 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md disabled:opacity-60">
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
          <div className="max-w-3xl mx-auto space-y-5">
            {messages.length === 0 && !isResponding && (
              <div className="flex flex-col items-center justify-center text-center py-16">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg mb-5">
                  <Sparkles className="w-7 h-7 text-white" />
                </div>
                <h2 className="font-display text-2xl font-bold text-slate-800 mb-2">Olá! Seja bem-vindo(a) à NUTRICLIN 👋</h2>
                <p className="text-slate-500 max-w-md leading-relaxed">
                  Sou o assistente virtual da clínica. Posso te ajudar com informações sobre nossos serviços,
                  valores e agendamento de consultas. Como posso te ajudar hoje?
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-8 w-full max-w-lg">
                  {[
                    "Quais serviços vocês oferecem?",
                    "Quero agendar uma consulta",
                    "Quais são os valores das consultas?",
                    "Vocês atendem online?",
                  ].map((s) => (
                    <button
                      key={s}
                      onClick={() => handleSend(s)}
                      className="text-left text-sm text-slate-600 rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-emerald-300 hover:bg-emerald-50/50 transition-all"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m, idx) => <MessageBubble key={idx} message={m} />)}
            {isResponding && messages[messages.length - 1]?.role === "user" && (
              <div className="flex gap-3 justify-start">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-sm">
                  <Loader2 className="w-4 h-4 animate-spin" />
                </div>
                <div className="bg-white border border-slate-100 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-300 animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-2 h-2 rounded-full bg-emerald-300 animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-2 h-2 rounded-full bg-emerald-300 animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        <div className="max-w-3xl mx-auto w-full">
          <ChatInput onSend={handleSend} disabled={isResponding} />
        </div>
      </main>
    </div>
  );
}