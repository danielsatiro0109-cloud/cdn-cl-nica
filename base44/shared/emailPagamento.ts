import { elegivel, obterAnamnese } from './anamnese.ts';
// Comprovante informativo, não é nota fiscal.
export async function enviarComprovanteEmail(base44, consulta, payment) {
  const pagamentos = await base44.asServiceRole.entities.Pagamento.filter({payment_id: String(payment.id)}, {limit: 1});
  const registro = (Array.isArray(pagamentos) ? pagamentos : pagamentos?.items || [])[0];
  if (!registro || registro.email_comprovante_enviado_em) return;
  const paciente = await base44.asServiceRole.entities.Paciente.get(consulta.paciente_id).catch(() => null);
  if (!paciente?.email) {
    await base44.asServiceRole.entities.Pagamento.update(registro.id, {email_comprovante_erro: 'Paciente sem e-mail cadastrado'});
    return;
  }
  let linkAnamnese = '';
  if (await elegivel(base44, consulta)) {
    await obterAnamnese(base44, consulta);
    linkAnamnese = 'https://cdnclinicavirtual.base44.app/anamnese?consulta=' + encodeURIComponent(consulta.id);
  }
  const metodo = payment.payment_method_id === 'pix' ? 'Pix' : (payment.payment_type_id?.includes('card') ? 'Cartão' : 'Mercado Pago');
  const valor = Number(payment.transaction_amount).toLocaleString('pt-BR', {style:'currency', currency:'BRL'});
  const data = payment.date_approved ? new Date(payment.date_approved).toLocaleString('pt-BR', {timeZone:'America/Manaus'}) : '';
  const texto = ['PORTAL NUTRICLIN', 'COMPROVANTE DE PAGAMENTO', 'Status: aprovado', 'Paciente: '+consulta.paciente_nome, 'Profissional: '+consulta.profissional_nome, 'Consulta: '+consulta.data+' às '+consulta.horario, 'Valor: '+valor, 'Forma: '+metodo, 'Transação Mercado Pago: '+payment.id, 'Aprovação: '+data, 'Comprovante informativo. Não é nota fiscal.'].join('\n');
  try {
    const bytes = new TextEncoder().encode(texto);
    const content = btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''));
    await base44.asServiceRole.integrations.Core.SendEmail({
      to: paciente.email, from_name:'PORTAL NUTRICLIN', subject:'Pagamento aprovado - PORTAL NUTRICLIN',
      body: 'Olá! Seu pagamento foi aprovado. O comprovante de pagamento segue em anexo.\n\nConsulta: '+consulta.data+' às '+consulta.horario+'\nProfissional: '+consulta.profissional_nome+(linkAnamnese ? '\n\nPreencha sua Anamnese Nutricional antes da consulta. Entre na conta vinculada ao agendamento: '+linkAnamnese : '')+'\n\nPORTAL NUTRICLIN',
      attachments: [{filename:'comprovante-pagamento.txt', content}]
    });
    await base44.asServiceRole.entities.Pagamento.update(registro.id, {email_comprovante_enviado_em: new Date().toISOString(), email_comprovante_erro:''});
  } catch (e) {
    await base44.asServiceRole.entities.Pagamento.update(registro.id, {email_comprovante_erro: String(e.message || e).slice(0,300)});
    throw e;
  }
}
