import { elegivel, obterAnamnese } from './anamnese.ts';

// Comprovante oficial de pagamento do PORTAL NUTRICLIN.
// Documento informativo emitido pelo portal; não substitui nota fiscal nem recibo fiscal.
function formatarData(valor) {
  if (!valor) return 'Não informado';
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return String(valor);
  return data.toLocaleString('pt-BR', { timeZone: 'America/Manaus', dateStyle: 'short', timeStyle: 'medium' });
}

function formatarValor(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function escaparHtml(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function pdfEscape(valor) {
  const especiais = {
    '€': 128, '‚': 130, 'ƒ': 131, '„': 132, '…': 133, '†': 134, '‡': 135,
    'ˆ': 136, '‰': 137, 'Š': 138, '‹': 139, 'Œ': 140, 'Ž': 142,
    '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150,
    '—': 151, '˜': 152, '™': 153, 'š': 154, '›': 155, 'œ': 156,
    'ž': 158, 'Ÿ': 159, 'À': 192, 'Á': 193, 'Â': 194, 'Ã': 195,
    'Ä': 196, 'Å': 197, 'Ç': 199, 'È': 200, 'É': 201, 'Ê': 202,
    'Ë': 203, 'Ì': 204, 'Í': 205, 'Î': 206, 'Ï': 207, 'Ñ': 209,
    'Ò': 210, 'Ó': 211, 'Ô': 212, 'Õ': 213, 'Ö': 214, 'Ù': 217,
    'Ú': 218, 'Û': 219, 'Ü': 220, 'Ý': 221, 'à': 224, 'á': 225,
    'â': 226, 'ã': 227, 'ä': 228, 'å': 229, 'ç': 231, 'è': 232,
    'é': 233, 'ê': 234, 'ë': 235, 'ì': 236, 'í': 237, 'î': 238,
    'ï': 239, 'ñ': 241, 'ò': 242, 'ó': 243, 'ô': 244, 'õ': 245,
    'ö': 246, 'ù': 249, 'ú': 250, 'û': 251, 'ü': 252, 'ý': 253,
  };
  return Array.from(String(valor ?? '')).map((char) => {
    const code = especiais[char] ?? char.charCodeAt(0);
    if (code < 32 || code > 126) return '\\' + code.toString(8).padStart(3, '0');
    if (char === '(' || char === ')' || char === '\\') return '\\' + char;
    return char;
  }).join('');
}

function gerarPdf(dados) {
  const linhas = [
    ['Paciente', dados.paciente],
    ['Profissional', dados.profissional],
    ['Consulta', dados.consulta],
    ['Valor', dados.valor],
    ['Forma de pagamento', dados.metodo],
    ['Instituição', 'Mercado Pago'],
    ['Transação', dados.transacao],
    ['Aprovação', dados.aprovacao],
  ];
  const ops = [];
  const texto = (x, y, tamanho, conteudo, cor = '0.06 0.16 0.34') => {
    ops.push(`BT /F1 ${tamanho} Tf ${cor} rg 1 0 0 1 ${x} ${y} Tm (${pdfEscape(conteudo)}) Tj ET`);
  };
  ops.push('0.02 0.43 0.82 rg 0 790 595 52 re f');
  ops.push('1 1 1 rg 0 0 0 0 re f');
  texto(42, 814, 22, 'PORTAL NUTRICLIN', '1 1 1');
  texto(42, 797, 10, 'Sua saúde começa aqui.', '1 1 1');
  ops.push('0.02 0.68 0.30 rg 42 704 511 54 re f');
  texto(66, 733, 21, 'PAGAMENTO APROVADO', '1 1 1');
  texto(66, 714, 10, 'Seu pagamento foi processado com sucesso.', '1 1 1');
  texto(42, 660, 30, dados.valor, '0.03 0.22 0.48');
  texto(42, 634, 10, 'PAGAMENTO VIA ' + dados.metodo.toUpperCase(), '0.02 0.43 0.82');
  ops.push('0.91 0.95 0.99 rg 42 435 511 172 re f');
  texto(60, 580, 15, 'DADOS DA CONSULTA');
  let y = 552;
  for (const [rotulo, valor] of linhas.slice(0, 3)) {
    texto(60, y, 10, rotulo + ':', '0.28 0.36 0.48');
    texto(190, y, 10, valor);
    y -= 27;
  }
  ops.push('0.91 0.95 0.99 rg 42 260 511 151 re f');
  texto(60, 384, 15, 'DETALHES DA TRANSACAO');
  y = 357;
  for (const [rotulo, valor] of linhas.slice(3)) {
    texto(60, y, 10, rotulo + ':', '0.28 0.36 0.48');
    texto(190, y, 10, valor);
    y -= 22;
  }
  ops.push('0.88 0.98 0.91 rg 42 158 511 70 re f');
  texto(60, 198, 13, 'Pagamento recebido com sucesso!', '0.02 0.43 0.20');
  texto(60, 177, 10, 'Obrigado por escolher o Portal Nutriclin.', '0.06 0.16 0.34');
  texto(42, 123, 11, 'Mercado Pago', '0.02 0.43 0.82');
  texto(42, 101, 9, 'Comprovante informativo. Nao e nota fiscal.', '0.32 0.38 0.48');
  texto(42, 75, 8, 'Emitido pelo Portal Nutriclin. O Mercado Pago e identificado como instituicao de pagamento.', '0.32 0.38 0.48');
  const stream = ops.join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((obj, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return btoa(pdf);
}

function montarEmailHtml(dados) {
  const campo = (nome, valor) => `<tr><td style="padding:8px 0;color:#64748b;font-size:14px;border-bottom:1px solid #e8eef6;">${nome}</td><td align="right" style="padding:8px 0;color:#102b54;font-size:14px;font-weight:600;border-bottom:1px solid #e8eef6;">${escaparHtml(valor)}</td></tr>`;
  return `
  <div style="margin:0;padding:28px 12px;background:#f2f6fb;font-family:Arial,Helvetica,sans-serif;color:#102b54;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;margin:0 auto;background:#fff;border:1px solid #dce8f6;border-radius:18px;overflow:hidden;">
      <tr><td style="padding:26px 30px;background:linear-gradient(120deg,#eaf5ff,#fff);border-top:7px solid #0876d1;">
        <div style="font-size:25px;line-height:1.1;font-weight:800;letter-spacing:.4px;color:#0755a5;">PORTAL NUTRICLIN</div>
        <div style="margin-top:7px;color:#24558a;font-size:15px;font-style:italic;">Sua saúde começa aqui.</div>
      </td></tr>
      <tr><td align="center" style="padding:26px 24px 12px;">
        <div style="display:inline-block;padding:10px 22px;background:#e7f8ed;color:#07833b;border-radius:30px;font-weight:800;font-size:17px;">✓ &nbsp; PAGAMENTO APROVADO</div>
        <div style="margin-top:20px;color:#0b2c59;font-size:38px;font-weight:800;">${escaparHtml(dados.valor)}</div>
        <div style="margin-top:5px;color:#64748b;font-size:12px;letter-spacing:1px;">PAGAMENTO VIA ${escaparHtml(dados.metodo.toUpperCase())}</div>
      </td></tr>
      <tr><td style="padding:18px 30px 8px;"><div style="font-size:17px;font-weight:800;color:#0755a5;margin-bottom:8px;">Dados da consulta</div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          ${campo('Paciente', dados.paciente)}
          ${campo('Profissional', dados.profissional)}
          ${campo('Consulta', dados.consulta)}
        </table>
      </td></tr>
      <tr><td style="padding:18px 30px 8px;"><div style="font-size:17px;font-weight:800;color:#0755a5;margin-bottom:8px;">Detalhes da transação</div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          ${campo('Forma de pagamento', dados.metodo)}
          ${campo('Instituição', 'Mercado Pago')}
          ${campo('Transação', dados.transacao)}
          ${campo('Aprovação', dados.aprovacao)}
        </table>
      </td></tr>
      <tr><td style="padding:22px 30px;">
        <div style="padding:18px;background:#e8f8ee;border-radius:12px;text-align:center;">
          <div style="font-size:17px;font-weight:800;color:#07833b;">Pagamento recebido com sucesso!</div>
          <div style="margin-top:7px;font-size:14px;line-height:1.5;color:#173b69;">Obrigado por escolher o Portal Nutriclin.<br>Seu pagamento foi confirmado e sua consulta está registrada.</div>
        </div>
      </td></tr>
      <tr><td align="center" style="padding:5px 24px 24px;">
        <div style="font-size:20px;font-weight:800;color:#0755a5;">mercado <span style="color:#00a6e8;">pago</span></div>
        <div style="margin-top:10px;color:#64748b;font-size:12px;font-style:italic;">Comprovante informativo. Não é nota fiscal.</div>
        <div style="margin-top:8px;color:#94a3b8;font-size:11px;">Documento emitido pelo Portal Nutriclin. Mercado Pago identificado como instituição de pagamento.</div>
      </td></tr>
    </table>
  </div>`;
}

export async function enviarComprovanteEmail(base44, consulta, payment) {
  const pagamentos = await base44.asServiceRole.entities.Pagamento.filter(
    { payment_id: String(payment.id) }, { limit: 1 }
  );
  const registro = (Array.isArray(pagamentos) ? pagamentos : pagamentos?.items || [])[0];
  if (!registro || registro.email_comprovante_enviado_em) return;

  const paciente = await base44.asServiceRole.entities.Paciente.get(consulta.paciente_id)
    .catch((error) => (error.status === 404 ? null : Promise.reject(error)));
  if (!paciente?.email) {
    await base44.asServiceRole.entities.Pagamento.update(registro.id, {
      email_comprovante_erro: 'Paciente sem e-mail cadastrado',
    });
    return;
  }

  let linkAnamnese = '';
  if (await elegivel(base44, consulta)) {
    await obterAnamnese(base44, consulta);
    linkAnamnese = 'https://cdnclinicavirtual.base44.app/anamnese?consulta=' + encodeURIComponent(consulta.id);
  }

  const metodo = payment.payment_method_id === 'pix'
    ? 'Pix'
    : (payment.payment_type_id?.includes('card') ? 'Cartão' : 'Mercado Pago');
  const dados = {
    paciente: consulta.paciente_nome || paciente.nome_completo || 'Paciente',
    profissional: consulta.profissional_nome || 'Profissional',
    consulta: `${consulta.data || ''} às ${consulta.horario || ''}`.trim(),
    valor: formatarValor(payment.transaction_amount),
    metodo,
    transacao: String(payment.id),
    aprovacao: formatarData(payment.date_approved),
  };
  const pdf = gerarPdf(dados);
  const pdfFilename = `comprovante-pagamento-${String(payment.id)}.pdf`;
  const html = montarEmailHtml(dados);
  const texto = [
    'PORTAL NUTRICLIN',
    'Sua saúde começa aqui.',
    'PAGAMENTO APROVADO',
    'Paciente: ' + dados.paciente,
    'Profissional: ' + dados.profissional,
    'Consulta: ' + dados.consulta,
    'Valor: ' + dados.valor,
    'Forma: ' + dados.metodo,
    'Instituição: Mercado Pago',
    'Transação: ' + dados.transacao,
    'Aprovação: ' + dados.aprovacao,
    'Comprovante informativo. Não é nota fiscal.',
  ].join('\n');

  try {
    await base44.asServiceRole.integrations.Core.SendEmail({
      to: paciente.email,
      from_name: 'PORTAL NUTRICLIN',
      subject: 'Pagamento aprovado | Portal Nutriclin',
      html,
      text: texto + (linkAnamnese
        ? '\n\nAntes da consulta, preencha sua Anamnese Nutricional: ' + linkAnamnese
        : ''),
      category: 'transactional',
      attachments: [{ filename: pdfFilename, content: pdf }],
    });
    await base44.asServiceRole.entities.Pagamento.update(registro.id, {
      email_comprovante_enviado_em: new Date().toISOString(),
      email_comprovante_erro: '',
    });
  } catch (error) {
    await base44.asServiceRole.entities.Pagamento.update(registro.id, {
      email_comprovante_erro: String(error.message || error).slice(0, 300),
    });
    throw error;
  }
}
