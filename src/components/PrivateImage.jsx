import React, { useEffect, useState } from "react";
import { Image } from "@/components/ui/image";
import { base44 } from "@/api/base44Client";

export default function PrivateImage({ uri, className, fittingType = "fill", alt = "" }) {
  const [src, setSrc] = useState("");

  useEffect(() => {
    let ativo = true;
    if (!uri) {
      setSrc("");
      return;
    }
    if (/^https?:\/\//i.test(uri)) {
      setSrc(uri);
      return;
    }
    base44.integrations.Core.CreateFileSignedUrl({ file_uri: uri })
      .then((res) => { if (ativo) setSrc(res?.signed_url || ""); })
      .catch(() => { if (ativo) setSrc(""); });
    return () => { ativo = false; };
  }, [uri]);

  if (!src) return <div className={className} aria-hidden="true" />;
  return <Image src={src} className={className} fittingType={fittingType} alt={alt} />;
}