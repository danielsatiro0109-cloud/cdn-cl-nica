import { elegivel, obterAnamnese } from './anamnese.ts';
import { enviarMensagemWhatsApp } from './whatsapp.ts';
export async function notificarAnamnese(b:any,c:any) {
 if(!await elegivel(b,c)) return;
 await obterAnamnese(b,c);
 const link='https://cdnclinicavirtual.base44.app/anamnese?consulta='+encodeURIComponent(c.id);
 await enviarMensagemWhatsApp(b,{consulta:c,tipo:'anamnese_nutricional',texto:'Olá, '+c.paciente_nome+'! Seu pagamento foi confirmado. Antes da consulta, preencha sua Anamnese Nutricional. Entre na conta vinculada ao agendamento para acessar sua ficha: '+link+'\nPORTAL NUTRICLIN'});
}