import React, { useState, useRef } from "react";
import { Image } from "@/components/ui/image";
import { base44 } from "@/api/base44Client";
import { Upload, Loader2, X, User, Camera } from "lucide-react";

export default function PhotoUpload({ value, onChange, label = "Foto" }) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef(null);
  const cameraRef = useRef(null);

  const handleFile = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
      onChange(file_url);
    } catch (e) {} finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <label className="text-sm font-medium text-slate-700 mb-1.5 block">{label}</label>
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative w-20 h-20 rounded-full overflow-hidden bg-slate-100 border-2 border-slate-200 flex items-center justify-center flex-shrink-0">
          {value ? (
            <>
              <Image src={value} className="w-full h-full" fittingType="fill" />
              <button
                type="button"
                onClick={() => onChange("")}
                className="absolute top-0 right-0 w-5 h-5 bg-rose-500 rounded-bl-lg flex items-center justify-center"
              >
                <X className="w-3 h-3 text-white" />
              </button>
            </>
          ) : (
            <User className="w-8 h-8 text-slate-300" />
          )}
        </div>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="flex items-center gap-2 text-sm text-emerald-600 font-medium px-4 py-2.5 rounded-xl border border-emerald-200 hover:bg-emerald-50 transition-all disabled:opacity-50"
          >
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            Galeria
          </button>
          <button
            type="button"
            onClick={() => cameraRef.current?.click()}
            disabled={uploading}
            className="flex items-center gap-2 text-sm text-slate-600 font-medium px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 transition-all disabled:opacity-50"
          >
            <Camera className="w-4 h-4" />
            Câmera
          </button>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </div>
    </div>
  );
}