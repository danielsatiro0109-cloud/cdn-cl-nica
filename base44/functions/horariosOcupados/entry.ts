import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const STATUS_BLOQUEIA = ['SOLICITADA', 'ACEITA', 'AGUARDANDO_PAGAMENTO', 'PAGA', 'CONCLUIDA'];
const JANELA_PENDENTE_MS = 30 * 60 * 1000;

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const profissionalId = String(body.profissional_id || '').trim();
    const data = String(body.data || '').trim();
    if (!profissionalId || !data) return Response.json({ ocupados: [] });

    const encontrados = await base44.asServiceRole.entities.Consulta.filter(
      { profissional_id: profissionalId, data },
      { limit: 200 }
    );
    const lista = Array.isArray(encontrados) ? encontrados : (encontrados?.items || []);
    const agora = Date.now();
    const ocupados = lista
      .filter((c: any) => {
        if (!STATUS_BLOQUEIA.includes(c.status)) return false;
        if (c.status !== 'AGUARDANDO_PAGAMENTO') return true;
        const criado = new Date(c.created_date).getTime();
        return !Number.isFinite(criado) || agora - criado < JANELA_PENDENTE_MS;
      })
      .flatMap((c: any) => {
        const [h, m] = String(c.horario || '').split(':').map(Number);
        if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) return [];
        const inicio = h * 60 + m;
        const duracao = Number(c.duracao_minutos) > 0 ? Number(c.duracao_minutos) : 30;
        return Array.from({ length: Math.min(Math.ceil(duracao), 1440 - inicio) }, (_, i) => {
          const minuto = inicio + i;
          return `${String(Math.floor(minuto / 60)).padStart(2, '0')}:${String(minuto % 60).padStart(2, '0')}`;
        });
      });

    return Response.json({ ocupados: [...new Set(ocupados)] });
  } catch (error) {
    return Response.json({ ocupados: [], error: error.message }, { status: 500 });
  }
}