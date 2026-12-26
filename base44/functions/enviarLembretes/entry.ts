import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { enviarMensagemWhatsApp, textoLembrete } from '../../shared/whatsapp.ts';

const OFFSET_BRASILIA = '-04:00';

function tipoDoLembrete(minutosAteConsulta) {
  if (minutosAteConsulta > 660 && minutosAteConsulta <= 720) return 'lembrete_12h';
  if (minutosAteConsulta > 120 && minutosAteConsulta <= 180) return 'lembrete_3h';
  return null;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const pagina = await base44.asServiceRole.entities.Consulta.filter({ status: 'PAGA' }, { sort: '-data', limit: 200 });
    const consultas = pagina?.items || [];
    const agora = Date.now();

    const pendentes = [];
    consultas.forEach((consulta) => {
      if (!consulta.data || !consulta.horario) return;
      const inicio = Date.parse(`${consulta.data}T${consulta.horario}:00${OFFSET_BRASILIA}`);
      if (Number.isNaN(inicio)) return;
      const tipo = tipoDoLembrete((inicio - agora) / 60000);
      if (tipo) pendentes.push({ consulta, tipo });
    });

    const resultados = await Promise.allSettled(
      pendentes.map(({ consulta, tipo }) =>
        enviarMensagemWhatsApp(base44, { consulta, tipo, texto: textoLembrete(consulta, tipo) })
      )
    );

    const enviados = resultados
      .map((resultado, indice) => ({
        consulta_id: pendentes[indice].consulta.id,
        tipo: pendentes[indice].tipo,
        ...(resultado.status === 'fulfilled' ? resultado.value : { enviado: false, motivo: 'erro' }),
      }))
      .filter((item) => item.enviado);

    return Response.json({ ok: true, verificadas: consultas.length, lembretes: pendentes.length, enviados: enviados.length });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}