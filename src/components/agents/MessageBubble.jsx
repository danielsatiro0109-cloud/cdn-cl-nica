import React, { useState } from "react";
import { Bot, User, ChevronDown, ChevronRight, Check, Loader2, X, AlertCircle } from "lucide-react";
import ReactMarkdown from "react-markdown";

const statusConfig = {
  pending: { icon: Loader2, spin: true, color: "text-amber-500", label: "Pendente" },
  running: { icon: Loader2, spin: true, color: "text-blue-500", label: "Executando" },
  in_progress: { icon: Loader2, spin: true, color: "text-blue-500", label: "Em andamento" },
  completed: { icon: Check, spin: false, color: "text-emerald-500", label: "Concluído" },
  success: { icon: Check, spin: false, color: "text-emerald-500", label: "Concluído" },
  failed: { icon: X, spin: false, color: "text-rose-500", label: "Falhou" },
  error: { icon: AlertCircle, spin: false, color: "text-rose-500", label: "Erro" },
};

function FunctionDisplay({ toolCall }) {
  const [expanded, setExpanded] = useState(false);
  const status = toolCall.status || "pending";
  const cfg = statusConfig[status] || statusConfig.pending;
  const Icon = cfg.icon;
  const isFailed = status === "failed" || status === "error";
  const hideDetails = toolCall.display_projection?.hide_details && toolCall.display_projection?.details_redacted;

  let parsedArgs = toolCall.arguments_string;
  try { parsedArgs = JSON.parse(toolCall.arguments_string); } catch { /* keep raw */ }
  let parsedResults = toolCall.results;
  if (typeof parsedResults === "string") {
    try { parsedResults = JSON.parse(parsedResults); } catch { /* keep raw */ }
  }

  const label = toolCall.display_projection?.label || toolCall.name;

  return (
    <div className="mt-2 text-xs rounded-lg border border-emerald-100 bg-emerald-50/40 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 w-full px-3 py-2 hover:bg-emerald-50 transition-colors"
      >
        {hideDetails ? (
          <span className={`flex items-center gap-1.5 font-medium ${isFailed ? "text-rose-600" : "text-emerald-700"}`}>
            <Icon className={`w-3.5 h-3.5 ${cfg.spin ? "animate-spin" : ""}`} />
            {isFailed ? (toolCall.display_projection?.error_label || label) : (toolCall.status && ["pending", "running", "in_progress"].includes(status) ? (toolCall.display_projection?.active_label || label) : label)}
          </span>
        ) : (
          <>
            <Icon className={`w-3.5 h-3.5 ${cfg.spin ? "animate-spin" : ""} ${cfg.color}`} />
            <span className="font-medium text-emerald-800">{label}</span>
            <span className="text-emerald-500/70">{cfg.label}</span>
            <span className="ml-auto text-emerald-400">
              {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </span>
          </>
        )}
      </button>
      {!hideDetails && expanded && (
        <div className="px-3 pb-3 space-y-2">
          {parsedArgs && (
            <div>
              <p className="font-semibold text-emerald-700 mb-1">Parâmetros:</p>
              <pre className="whitespace-pre-wrap break-words text-emerald-900/80 bg-white/60 rounded p-2">{JSON.stringify(parsedArgs, null, 2)}</pre>
            </div>
          )}
          {parsedResults !== undefined && (
            <div>
              <p className="font-semibold text-emerald-700 mb-1">Resultado:</p>
              <pre className="whitespace-pre-wrap break-words text-emerald-900/80 bg-white/60 rounded p-2">{JSON.stringify(parsedResults, null, 2)}</pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function MessageBubble({ message }) {
  const isUser = message.role === "user";
  return (
    <div className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-sm">
          <Bot className="w-4 h-4" />
        </div>
      )}
      <div className={`max-w-[80%] ${isUser ? "order-1" : ""}`}>
        <div className={`rounded-2xl px-4 py-3 shadow-sm ${
          isUser
            ? "bg-emerald-600 text-white rounded-tr-sm"
            : "bg-white text-slate-800 border border-slate-100 rounded-tl-sm"
        }`}>
          {message.content && (isUser
            ? <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.content}</p>
            : <div className="text-sm prose prose-sm max-w-none prose-p:my-1 prose-ul:my-1 prose-li:my-0">
                <ReactMarkdown>{message.content}</ReactMarkdown>
              </div>
          )}
          {message.tool_calls?.map((tc, idx) => <FunctionDisplay key={idx} toolCall={tc} />)}
        </div>
      </div>
      {isUser && (
        <div className="flex-shrink-0 order-2 w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 shadow-sm">
          <User className="w-4 h-4" />
        </div>
      )}
    </div>
  );
}