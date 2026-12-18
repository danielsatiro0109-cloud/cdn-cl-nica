import React from "react";
import ConviteLinkCard from "@/components/ConviteLinkCard";
import { LINK_CADASTRO_PROFISSIONAL } from "@/lib/appLinks";

export default function ConviteProfissionalCard() {
  return (
    <ConviteLinkCard
      link={LINK_CADASTRO_PROFISSIONAL}
      titulo="Link e QR Code de cadastro"
      descricao="Compartilhe com o profissional para ele mesmo preencher o cadastro."
      whatsappTexto="Olá! Cadastre seu perfil de profissional na CDN-CLÍNICA VIRTUAL:"
    />
  );
}