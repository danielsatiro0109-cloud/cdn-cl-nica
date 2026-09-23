import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Copy, QrCode, Landmark, CreditCard, MessageCircle, Banknote } from "lucide-react";

// Configuração de pagamento da clínica — atualize com os dados reais da NUTRICLIN
const PAYMENT_CONFIG = {
  pix_key: "nutriclin@pix.com.br",
  pix_tipo: "E-mail",
  banco: "Banco Exemplo S.A.",
  agencia: "0001",
  conta: "12345-6",
  conta_tipo: "Corrente",
  titular: "Clínica NUTRICLIN LTDA",
  cpf_cnpj: "00.000.000/0001-00",
};

const paymentMethods = [
  { id: "pix", label: "PIX", icon: QrCode },
  { id: "transferencia", label: "Transferência", icon: Landmark },
  { id: "cartao", label: "Cartão", icon: CreditCard },
];

export default function PaymentStep({ agendamento }) {
  const [method, setMethod] = useState("pix");
  const [copied, setCopied] = useState(false);

  const valor = Number(agendamento.valor || 0).toFixed(2);
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=10&data=${encodeURIComponent(PAYMENT_CONFIG.pix_key)}`;

  const copyPixKey = () => {
    navigator.clipboard?.writeText(PAYMENT_CONFIG.pix_key);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const whatsappLink = (type) => {
    const phone = (agendamento.paciente_telefone || "").replace(/\D/g, "");
    let msg = "";
    if (type === "pix") {
      msg = `Olá ${agendamento.paciente_nome}! Pagamento via PIX:\n\n🔑 Chave: ${PAYMENT_CONFIG.pix_key} (${PAYMENT_CONFIG.pix_tipo})\n💰 Valor: R$ ${valor}\n\nApós o pagamento, sua consulta será confirmada!`;
    } else if (type === "transferencia") {
      msg = `Olá ${agendamento.paciente_nome}! Dados para transferência:\n\n🏦 Banco: ${PAYMENT_CONFIG.banco}\n👤 Titular: ${PAYMENT_CONFIG.titular}\n📄 CPF/CNPJ: ${PAYMENT_CONFIG.cpf_cnpj}\n🏦 Agência: ${PAYMENT_CONFIG.agencia}\n💳 Conta: ${PAYMENT_CONFIG.conta} (${PAYMENT_CONFIG.conta_tipo})\n💰 Valor: R$ ${valor}\n\nEnvie o comprovante para confirmação.`;
    } else {
      msg = `Olá ${agendamento.paciente_nome}! Solicito link de pagamento com cartão de crédito no valor de R$ ${valor} para a consulta agendada.`;
    }
    return `https://wa.me/55${phone}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div className="py-4">
      {/* Confirmation header */}
      <div className="text-center mb-5">
        <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-3">
          <Check className="w-7 h-7 text-emerald-600" />
        </div>
        <h2 className="font-display text-xl font-bold text-slate-800">Agendamento realizado!</h2>
        <p className="text-sm text-slate-500 mt-1">Valor a pagar: <span className="font-bold text-emerald-600">R$ {valor}</span></p>
      </div>

      {/* Appointment summary */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 mb-5 text-sm shadow-sm">
        <div className="grid grid-cols-2 gap-y-2 text-slate-600">
          <span className="text-slate-400">Data</span>
          <span className="font-medium text-right">{new Date(agendamento.data + "T00:00").toLocaleDateString("pt-BR")}</span>
          <span className="text-slate-400">Horário</span>
          <span className="font-medium text-right">{agendamento.horario}</span>
          {agendamento.nutricionista_nome && (
            <>
              <span className="text-slate-400">Profissional</span>
              <span className="font-medium text-right">{agendamento.nutricionista_nome}</span>
            </>
          )}
          <span className="text-slate-400">Serviço</span>
          <span className="font-medium text-right">{agendamento.tipo_consulta}</span>
        </div>
      </div>

      {/* Payment method selection */}
      <h3 className="font-semibold text-slate-800 mb-3 text-sm">Escolha a forma de pagamento:</h3>
      <div className="grid grid-cols-3 gap-2 mb-5">
        {paymentMethods.map((m) => {
          const Icon = m.icon;
          return (
            <button
              key={m.id}
              onClick={() => setMethod(m.id)}
              className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all ${method === m.id ? "border-emerald-500 bg-emerald-50" : "border-slate-100 bg-white hover:border-emerald-200"}`}
            >
              <Icon className={`w-5 h-5 ${method === m.id ? "text-emerald-600" : "text-slate-400"}`} />
              <span className={`text-xs font-medium ${method === m.id ? "text-emerald-700" : "text-slate-500"}`}>{m.label}</span>
            </button>
          );
        })}
      </div>

      {/* Payment details */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
        {method === "pix" && (
          <div className="text-center">
            <p className="text-xs text-slate-500 mb-3">Escaneie o QR Code ou copie a chave PIX:</p>
            <div className="inline-block p-3 bg-white rounded-2xl border border-slate-100 shadow-sm mb-3">
              <img src={qrUrl} alt="QR Code PIX" className="w-44 h-44 rounded-lg" />
            </div>
            <div className="flex items-center gap-2 bg-slate-50 rounded-xl p-3">
              <span className="flex-1 text-sm font-medium text-slate-700 text-left truncate">{PAYMENT_CONFIG.pix_key}</span>
              <button onClick={copyPixKey} className="flex items-center gap-1 text-xs text-emerald-600 font-medium px-2 py-1.5 rounded-lg hover:bg-emerald-50 transition-all">
                {copied ? <><Check className="w-3.5 h-3.5" /> Copiado</> : <><Copy className="w-3.5 h-3.5" /> Copiar</>}
              </button>
            </div>
            <a href={whatsappLink("pix")} target="_blank" rel="noopener noreferrer" className="mt-4 w-full flex items-center justify-center gap-2 bg-[#25D366] text-white font-medium py-2.5 rounded-xl shadow-md hover:opacity-90 transition-all">
              <MessageCircle className="w-4 h-4" /> Enviar dados por WhatsApp
            </a>
          </div>
        )}

        {method === "transferencia" && (
          <div>
            <div className="flex items-center gap-2 text-slate-800 font-semibold mb-3">
              <Banknote className="w-4 h-4 text-emerald-500" /> Dados bancários
            </div>
            <div className="space-y-2 text-sm">
              {[
                ["Banco", PAYMENT_CONFIG.banco],
                ["Titular", PAYMENT_CONFIG.titular],
                ["CPF/CNPJ", PAYMENT_CONFIG.cpf_cnpj],
                ["Agência", PAYMENT_CONFIG.agencia],
                ["Conta", `${PAYMENT_CONFIG.conta} (${PAYMENT_CONFIG.conta_tipo})`],
                ["Valor", `R$ ${valor}`],
              ].map(([label, val]) => (
                <div key={label} className="flex justify-between border-b border-slate-50 pb-2">
                  <span className="text-slate-400">{label}</span>
                  <span className="font-medium text-slate-700">{val}</span>
                </div>
              ))}
            </div>
            <a href={whatsappLink("transferencia")} target="_blank" rel="noopener noreferrer" className="mt-4 w-full flex items-center justify-center gap-2 bg-[#25D366] text-white font-medium py-2.5 rounded-xl shadow-md hover:opacity-90 transition-all">
              <MessageCircle className="w-4 h-4" /> Enviar comprovante por WhatsApp
            </a>
          </div>
        )}

        {method === "cartao" && (
          <div className="text-center py-2">
            <CreditCard className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
            <p className="text-sm text-slate-600 mb-4">
              Você receberá um link de pagamento no valor de <span className="font-bold text-emerald-600">R$ {valor}</span> para pagar com cartão de crédito.
            </p>
            <a href={whatsappLink("cartao")} target="_blank" rel="noopener noreferrer" className="w-full flex items-center justify-center gap-2 bg-emerald-500 text-white font-medium py-2.5 rounded-xl shadow-md hover:bg-emerald-600 transition-all">
              <CreditCard className="w-4 h-4" /> Solicitar link de pagamento
            </a>
          </div>
        )}
      </div>

      <Link to="/" className="mt-5 block w-full text-center text-sm text-slate-500 hover:text-emerald-600 transition-colors">
        Voltar ao início
      </Link>
    </div>
  );
}