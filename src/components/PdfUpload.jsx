import React, { useRef, useState } from "react";
import { base44 } from "@/api/base44Client";
import { FileText, Loader2, Upload, X } from "lucide-react";

const LIMITE_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB por arquivo

export default function PdfUpload({ value = [], onChange, label = "Documentos em PDF" }) {
  const inputRef = useRef(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  const handleFiles = async (files) => {
    const lista = Array.from(files || []);
    if (lista.length === 0) return;
    setErro("");
    setEnviando(true);
    try {
      const novos = [...value];
      for (const file of lista) {
        if (file.type !== "application/pdf") {
          setErro(`"${file.name}" não é um arquivo PDF.`);
          continue;
        }
        if (file.size > LIMITE_BYTES) {
          setErro(`"${file.name}" ultrapassa o limite de 2 GB.`);
          continue;
        }
        const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
        novos.push({ nome: file.name, file_uri });
        onChange([...novos]);
      }
    } catch (e) {
      setErro("Não foi possível enviar o arquivo. Tente novamente.");
    } finally {
      setEnviando(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const abrir = async (doc) => {
    const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: doc.file_uri });
    window.open(signed_url, "_blank");
  };

  return (
    <div>
      <label className="text-sm font-medium text-slate-700 mb-1.5 block">{label}</label>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={enviando}
        className="w-full flex items-center justify-center gap-2 text-sm text-emerald-600 font-medium py-3 rounded-xl border border-dashed border-emerald-300 hover:bg-emerald-50 transition-all disabled:opacity-50"
      >
        {enviando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
        {enviando ? "Enviando arquivo..." : "Enviar arquivos PDF (até 2 GB cada)"}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        multiple
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      {erro && <p className="text-xs text-rose-500 mt-2">{erro}</p>}
      {value.length > 0 && (
        <ul className="mt-3 space-y-2">
          {value.map((doc, i) => (
            <li key={`${doc.file_uri}-${i}`} className="flex items-center gap-2 bg-slate-50 rounded-xl px-3 py-2">
              <FileText className="w-4 h-4 text-slate-400 flex-shrink-0" />
              <button
                type="button"
                onClick={() => abrir(doc)}
                className="flex-1 min-w-0 text-left text-xs text-slate-700 truncate hover:text-emerald-600"
              >
                {doc.nome}
              </button>
              <button
                type="button"
                onClick={() => onChange(value.filter((_, idx) => idx !== i))}
                className="w-6 h-6 rounded-lg bg-white flex items-center justify-center text-slate-400 hover:text-rose-500"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}