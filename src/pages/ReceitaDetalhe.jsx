import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, Loader2, Printer, Upload, FileCheck2, AlertCircle } from "lucide-react";
import ReceitaDocumento from "@/components/receitas/ReceitaDocumento";

export default function ReceitaDetalhe() {
  const { id } = useParams();
  const [receita, setReceita] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    base44.entities.Receita.get(id)
      .then(setReceita)
      .catch(() => setReceita(null))
      .finally(() => setLoading(false));
  }, [id]);

  const enviarAssinada = async (evento) => {
    const arquivo = evento.target.files?.[0];
    if (!arquivo) return;
    setEnviando(true);
    setErro("");
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file: arquivo });
      const res = await base44.functions.invoke("salvarReceita", {
        acao: "assinar",
        receita_id: id,
        arquivo_assinado: file_uri,
      });
      if (res?.data?.receita) setReceita(res.data.receita);
    } catch (e) {
      setErro(e?.response?.data?.error || "Não foi possível registrar o PDF assinado.");
    } finally {
      setEnviando(false);
    }
  };

  const abrirAssinada = async () => {
    if (!receita?.arquivo_assinado) return;
    const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({
      file_uri: receita.arquivo_assinado,
    });
    window.open(signed_url, "_blank", "noopener,noreferrer");
  };

  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-emerald-400" /></div>;
  }

  if (!receita) {
    return (
      <div className="text-center py-20">
        <p className="text-slate-400">Receita não encontrada.</p>
        <Link to="/receitas" className="text-sm text-emerald-600 mt-2 inline-block">Voltar para receitas</Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex items-center justify-between mb-4">
        <Link to="/receitas" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-emerald-600 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Receitas
        </Link>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-1.5 text-xs bg-slate-100 text-slate-700 px-3 py-1.5 rounded-lg font-medium hover:bg-slate-200 transition-all print:hidden"
        >
          <Printer className="w-3.5 h-3.5" /> Imprimir / salvar PDF
        </button>
      </div>

      <ReceitaDocumento receita={receita} />

      <div className="mt-5 bg-white rounded-2xl border border-slate-100 p-4 shadow-sm print:hidden">
        <h2 className="text-sm font-semibold text-slate-800 mb-1">Assinatura digital</h2>
        <p className="text-xs text-slate-500 leading-relaxed">
          A assinatura é obrigatória e deve ser feita pelo <strong>GOV.BR</strong>: baixe o PDF desta receita,
          assine no assinador oficial (assinatura.gov.br) com a sua conta gov.br e envie aqui o arquivo assinado.
        </p>

        {erro && <p className="text-xs text-rose-600 bg-rose-50 rounded-xl px-3 py-2 mt-3">{erro}</p>}

        {receita.status === "assinada" ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg">
              <FileCheck2 className="w-3.5 h-3.5" /> Assinada no GOV.BR
            </span>
            <button
              onClick={abrirAssinada}
              className="text-xs font-medium text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg hover:bg-slate-200 transition-all"
            >
              Abrir PDF assinado
            </button>
          </div>
        ) : (
          <div className="mt-3">
            <div className="flex items-start gap-2 text-[11px] text-amber-800 bg-amber-50 border border-amber-100 rounded-xl p-3 mb-3">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
              <span>A receita só é válida com a assinatura do GOV.BR anexada.</span>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-medium bg-emerald-500 text-white px-3 py-2 rounded-lg cursor-pointer hover:bg-emerald-600 transition-all">
              {enviando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              Enviar PDF assinado
              <input type="file" accept="application/pdf" onChange={enviarAssinada} disabled={enviando} className="hidden" />
            </label>
          </div>
        )}
      </div>
    </div>
  );
}