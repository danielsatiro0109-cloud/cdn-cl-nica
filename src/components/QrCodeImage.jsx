import React, { useEffect, useState } from "react";
import QRCode from "qrcode";

export default function QrCodeImage({ value, className = "w-36 h-36", alt = "QR Code" }) {
  const [src, setSrc] = useState("");

  useEffect(() => {
    let ativo = true;
    if (!value) {
      setSrc("");
      return;
    }
    QRCode.toDataURL(value, { margin: 1, width: 320 })
      .then((dataUrl) => { if (ativo) setSrc(dataUrl); })
      .catch(() => { if (ativo) setSrc(""); });
    return () => { ativo = false; };
  }, [value]);

  if (!src) return <div className={`${className} rounded-lg bg-slate-50`} aria-hidden="true" />;
  return <img src={src} alt={alt} className={className} />;
}