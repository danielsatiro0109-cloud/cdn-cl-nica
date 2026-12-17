import React, { useEffect, useRef, useState } from "react";
import { Camera, Check, Loader2, RotateCcw, X } from "lucide-react";

export default function CameraCapture({ open, onClose, onCapture }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const previewUrlRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [erro, setErro] = useState("");
  const [preview, setPreview] = useState(null);

  const limparPreview = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreview(null);
  };

  useEffect(() => {
    if (!open) return undefined;
    let cancelado = false;
    setReady(false);
    setErro("");
    limparPreview();

    if (!navigator.mediaDevices?.getUserMedia) {
      setErro("Este navegador não permite acessar a câmera.");
      return undefined;
    }

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "user" }, audio: false })
      .catch(() => navigator.mediaDevices.getUserMedia({ video: true, audio: false }))
      .then((stream) => {
        if (cancelado) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
        setReady(true);
      })
      .catch(() => {
        setErro("Não foi possível acessar a câmera. Autorize a permissão no navegador e tente novamente.");
      });

    return () => {
      cancelado = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [open]);

  const tirarFoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) return;
      limparPreview();
      const url = URL.createObjectURL(blob);
      previewUrlRef.current = url;
      setPreview({ url, file: new File([blob], `foto-${Date.now()}.jpg`, { type: "image/jpeg" }) });
    }, "image/jpeg", 0.9);
  };

  const fechar = () => {
    limparPreview();
    onClose();
  };

  const confirmar = () => {
    if (!preview) return;
    onCapture(preview.file);
    fechar();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
          <h3 className="font-display text-sm font-bold text-slate-800">Tirar foto</h3>
          <button type="button" onClick={fechar} className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-slate-900 aspect-square relative flex items-center justify-center">
          {preview ? (
            <img src={preview.url} alt="Foto capturada" className="w-full h-full object-cover" />
          ) : (
            <>
              <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
              {!ready && !erro && <Loader2 className="w-6 h-6 text-white/70 animate-spin absolute" />}
              {erro && <p className="text-xs text-white/80 text-center px-6 absolute">{erro}</p>}
            </>
          )}
        </div>

        <div className="p-4 flex gap-3">
          {preview ? (
            <>
              <button
                type="button"
                onClick={() => { limparPreview(); }}
                className="flex-1 flex items-center justify-center gap-2 text-sm font-medium py-3 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="w-4 h-4" /> Repetir
              </button>
              <button
                type="button"
                onClick={confirmar}
                className="flex-1 flex items-center justify-center gap-2 text-sm font-medium py-3 rounded-xl bg-emerald-500 text-white hover:bg-emerald-600"
              >
                <Check className="w-4 h-4" /> Usar foto
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={tirarFoto}
              disabled={!ready}
              className="w-full flex items-center justify-center gap-2 text-sm font-medium py-3 rounded-xl bg-emerald-500 text-white hover:bg-emerald-600 disabled:opacity-50"
            >
              <Camera className="w-4 h-4" /> Tirar foto
            </button>
          )}
        </div>
      </div>
    </div>
  );
}