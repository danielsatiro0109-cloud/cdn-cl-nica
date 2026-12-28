import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const DIAS = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
const STATUS_BLOQUEIA = ['SOLICITADA', 'ACEITA', 'AGUARDANDO_PAGAMENTO', 'PAGA', 'CONCLUIDA'];
const JANELA_PENDENTE_MS = 30 * 60 * 1000;

const dataHoraLocal = (timeZone) => {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  const valor = Object.fromEntries(partes.map((p) => [p.type, p.value]));
  return {
    data: `${valor.year}-${valor.month}-${valor.day}`,
    minutos: Number(valor.hour) * 60 + Number(valor.minute),
  };
};

const paraMinutos = (hora) => {
  const [h, m] = String(hora || '00:00').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

const paraHora = (minutos) =>
  `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;

const lista = (resultado) => Array.isArray(resultado) ? resultado : (resultado?.items || []);

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Faça login para consultar a disponibilidade.' }, { status: 401 });
    if (!['admin', 'recepcao', 'paciente', 'user'].includes(user.role)) {
      return Response.json({ error: 'Perfil sem permissão para consultar a agenda.' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const profissionalId = String(body.profissional_id || '').trim();
    const duracao = Math.max(5, Math.min(240, Number(body.duracao_minutos || 30)));
    let timeZone = String(body.timezone || 'America/Manaus');
    try { new Intl.DateTimeFormat('pt-BR', { timeZone }).format(new Date()); }
    catch { timeZone = 'UTC'; }
    if (!profissionalId) return Response.json({ error: 'Profissional não informado.' }, { status: 400 });

    const profissional = await base44.asServiceRole.entities.Profissional.get(profissionalId)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!profissional || profissional.ativo === false) {
      return Response.json({ error: 'Profissional não encontrado ou inativo.' }, { status: 404 });
    }

    let encontrados = await base44.asServiceRole.entities.Disponibilidade.filter(
      { profissional_id: profissionalId },
      { limit: 500 }
    );
    let disponibilidades = lista(encontrados);
    // Compatibilidade com registros antigos: recupera pela listagem e filtra pelo ID canônico.
    if (!disponibilidades.length) {
      const todos = await base44.asServiceRole.entities.Disponibilidade.list();
      disponibilidades = lista(todos).filter((item) => String(item.profissional_id || '') === profissionalId);
    }
    if (!disponibilidades.length) return Response.json({ datas: [], profissional_id: profissionalId });

    const hoje = dataHoraLocal(timeZone);
    const [ano, mes, diaMes] = hoje.data.split('-').map(Number);
    const datasCandidatas = [];
    for (let offset = 0; offset < 60; offset++) {
      const dia = new Date(Date.UTC(ano, mes - 1, diaMes + offset));
      const diaSemana = DIAS[dia.getUTCDay()];
      if (!disponibilidades.some((bloco) => bloco.dia_semana === diaSemana)) continue;
      datasCandidatas.push({
        data: dia.toISOString().slice(0, 10),
        diaSemana,
        blocos: disponibilidades.filter((bloco) => bloco.dia_semana === diaSemana),
      });
    }

    const datas = [];
    for (let inicio = 0; inicio < datasCandidatas.length; inicio += 6) {
      const lote = datasCandidatas.slice(inicio, inicio + 6);
      const consultasPorData = await Promise.all(lote.map(async (item) => {
        const resultado = await base44.asServiceRole.entities.Consulta.filter(
          { profissional_id: profissionalId, data: item.data },
          { limit: 200 }
        );
        return { item, consultas: lista(resultado) };
      }));

      for (const { item, consultas } of consultasPorData) {
        const ocupados = new Set(consultas.filter((consulta) => {
          if (!STATUS_BLOQUEIA.includes(consulta.status)) return false;
          if (consulta.status !== 'AGUARDANDO_PAGAMENTO') return true;
          const criado = new Date(consulta.created_date).getTime();
          return !Number.isFinite(criado) || Date.now() - criado < JANELA_PENDENTE_MS;
        }).map((consulta) => {
          const inicio = paraMinutos(consulta.horario);
          const duracaoExistente = Number(consulta.duracao_minutos) > 0 ? Number(consulta.duracao_minutos) : 30;
          return { inicio, fim: inicio + duracaoExistente };
        }));

        const horarios = [];
        for (const bloco of item.blocos) {
          const inicioMinutos = paraMinutos(bloco.horario_inicio);
          const fimMinutos = paraMinutos(bloco.horario_fim);
          for (let minuto = inicioMinutos; minuto + duracao <= fimMinutos; minuto += duracao) {
            if (item.data === hoje.data && minuto <= hoje.minutos) continue;
            const horario = paraHora(minuto);
            if (![...ocupados].some((c) => minuto < c.fim && c.inicio < minuto + duracao)) horarios.push(horario);
          }
        }
        const horariosUnicos = [...new Set(horarios)].sort();
        if (horariosUnicos.length) datas.push({ data: item.data, horarios: horariosUnicos });
      }
    }

    return Response.json({ datas });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
