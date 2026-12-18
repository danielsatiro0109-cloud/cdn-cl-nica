import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const codigo = String(body.codigo || '').trim();
    if (!codigo) return Response.json({ valido: false }, { status: 400 });

    const encontrados = await base44.asServiceRole.entities.ComprovanteConsulta.filter({ codigo_unico: codigo }, { limit: 1 });
    const comprovante = (Array.isArray(encontrados) ? encontrados : (encontrados?.items || []))[0];
    if (!comprovante) return Response.json({ valido: false }, { status: 404 });

    return Response.json({
      valido: true,
      data: comprovante.data,
      horario: comprovante.horario,
      profissional_nome: comprovante.profissional_nome,
    });
  } catch (error) {
    return Response.json({ valido: false, error: error.message }, { status: 500 });
  }
}