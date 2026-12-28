import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { criarEventoReserva } from '../../shared/calendario.ts';

const STATUS_BLOQUEIA = ['SOLICITADA', 'ACEITA', 'AGUARDANDO_PAGAMENTO', 'PAGA', 'CONCLUIDA'];
const JANELA_PENDENTE_MS = 30 * 60 * 1000;

const soDigitos = (v: unknown) => String(v || '').replace(/\D/g, '');
const emailValido = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

function cpfValido(cpf: string) {
  const d = soDigitos(cpf);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const digito = (base: string) => {
    let soma = 0;
    for (let i = 0; i < base.length; i++) soma += Number(base[i]) * (base.length + 1 - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return digito(d.slice(0, 9)) === Number(d[9]) && digito(d.slice(0, 10)) === Number(d[10]);
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Faça login para agendar sua consulta.' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const nome = String(body.nome_completo || '').trim();
    const telefone = soDigitos(body.telefone);
    const email = String(body.email || user.email || '').trim().toLowerCase();
    const cpf = soDigitos(body.cpf);
    const rg = String(body.rg || '').trim();
    const endereco = String(body.endereco || '').trim();
    const dataNascimento = String(body.data_nascimento || '').trim();
    const alergias = String(body.alergias || '').trim();
    const medicamentos = String(body.medicamentos || '').trim();
    const observacoes = String(body.observacoes || '').trim();
    const historico = String(body.historico || '').trim();
    const data = String(body.data || '').trim();
    const horario = String(body.horario || '').trim();
    const servicoId = String(body.servico_id || '').trim();
    const profissionalId = String(body.profissional_id || '').trim();
    const objetivo = String(body.objetivo || '').trim();
    const modalidade = body.modalidade === 'online' ? 'online' : 'presencial';
    const consentimento = body.consentimento_lgpd === true;

    if (!nome) return Response.json({ error: 'Informe seu nome completo.' }, { status: 400 });
    if (!emailValido(email)) return Response.json({ error: 'E-mail inválido.' }, { status: 400 });
    if (telefone.length < 10 || telefone.length > 11) {
      return Response.json({ error: 'Telefone inválido. Use apenas números com DDD.' }, { status: 400 });
    }
    if (cpf && !cpfValido(cpf)) return Response.json({ error: 'CPF inválido.' }, { status: 400 });
    if (!data || !horario) return Response.json({ error: 'Informe data e horário.' }, { status: 400 });
    if (!profissionalId) return Response.json({ error: 'Selecione um profissional.' }, { status: 400 });
    if (!servicoId) return Response.json({ error: 'Selecione o tipo de consulta.' }, { status: 400 });

    const profissional = await base44.asServiceRole.entities.Profissional.get(profissionalId).catch(() => null);
    if (!profissional) return Response.json({ error: 'Profissional não encontrado.' }, { status: 404 });
    if (profissional.ativo === false) return Response.json({ error: 'Este profissional não está aceitando novos agendamentos.' }, { status: 403 });

    const servico = await base44.asServiceRole.entities.Servico.get(servicoId).catch(() => null);
    if (!servico) return Response.json({ error: 'Serviço não encontrado.' }, { status: 404 });
    const valor = Number(servico.valor || 0);
    if (!valor || valor <= 0) return Response.json({ error: 'Valor da consulta indisponível.' }, { status: 400 });

    // A agenda do profissional é a regra: só aceita dia e horário dentro dos blocos cadastrados.
    const DIAS = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
    const dataConsulta = new Date(`${data}T00:00:00`);
    if (Number.isNaN(dataConsulta.getTime())) {
      return Response.json({ error: 'Data inválida.' }, { status: 400 });
    }
    const paraMinutos = (hora: unknown) => {
      const [h, m] = String(hora || '00:00').split(':').map(Number);
      return (h || 0) * 60 + (m || 0);
    };
    const encontradas = await base44.asServiceRole.entities.Disponibilidade.filter(
      { profissional_id: profissionalId },
      { limit: 100 }
    );
    const blocos = Array.isArray(encontradas) ? encontradas : (encontradas?.items || []);
    const diaSemana = DIAS[dataConsulta.getDay()];
    const duracaoServico = Number(servico.duracao_minutos || 30);
    const inicioMinutos = paraMinutos(horario);
    const cabeNaAgenda = blocos
      .filter((b: any) => b.dia_semana === diaSemana)
      .some((b: any) => inicioMinutos >= paraMinutos(b.horario_inicio) && inicioMinutos + duracaoServico <= paraMinutos(b.horario_fim));

    if (!cabeNaAgenda) {
      const janelas = blocos
        .map((b: any) => `${b.dia_semana} das ${String(b.horario_inicio).slice(0, 5)} às ${String(b.horario_fim).slice(0, 5)}`)
        .join(', ');
      const mensagem = blocos.length
        ? `Horário fora da agenda de atendimento. Atendemos apenas: ${janelas}.`
        : 'Este profissional ainda não tem horários de atendimento configurados.';
      return Response.json({ error: mensagem }, { status: 400 });
    }

    const doDia = await base44.asServiceRole.entities.Consulta.filter(
      { profissional_id: profissionalId, data },
      { limit: 200 }
    );
    const lista = Array.isArray(doDia) ? doDia : (doDia?.items || []);
    const conflito = lista.some((c: any) => {
      if (!STATUS_BLOQUEIA.includes(c.status)) return false;
      if (c.status === 'AGUARDANDO_PAGAMENTO') {
        const criado = new Date(c.created_date).getTime();
        if (Number.isFinite(criado) && Date.now() - criado >= JANELA_PENDENTE_MS) return false;
      }
      const inicioExistente = paraMinutos(c.horario);
      const duracaoExistente = Number(c.duracao_minutos) > 0 ? Number(c.duracao_minutos) : 30;
      return inicioMinutos < inicioExistente + duracaoExistente &&
        inicioExistente < inicioMinutos + duracaoServico;
    });
    if (conflito) return Response.json({ error: 'Horário indisponível.' }, { status: 409 });

    const pacientes = await base44.asServiceRole.entities.Paciente.list();
    const listaPacientes = Array.isArray(pacientes) ? pacientes : (pacientes?.items || []);
    const paciente = listaPacientes.find((p: any) => p.user_id === user.id) || listaPacientes.find(
      (p: any) => String(p.email || '').trim().toLowerCase() === email
    );
    if (paciente?.profissional_indicacao_id && paciente.profissional_indicacao_id !== profissionalId) {
      return Response.json({ error: 'Seu cadastro foi realizado por indicação e está vinculado diretamente ao profissional indicado. Se precisar alterar esse vínculo, entre em contato com a clínica.' }, { status: 403 });
    }

    const agora = new Date().toISOString();
    let pacienteFinal = paciente;
    if (!paciente) {
      pacienteFinal = await base44.asServiceRole.entities.Paciente.create({
        nome_completo: nome,
        telefone,
        email,
        user_id: user.id,
        ...(cpf ? { cpf } : {}),
        ...(rg ? { rg } : {}),
        ...(endereco ? { endereco } : {}),
        ...(dataNascimento ? { data_nascimento: dataNascimento } : {}),
        ...(objetivo ? { objetivo } : {}),
        ...(alergias ? { alergias } : {}),
        ...(medicamentos ? { medicamentos } : {}),
        ...(observacoes ? { observacoes } : {}),
        ...(historico ? { historico } : {}),
        ...(consentimento ? { consentimento_lgpd_em: agora } : {}),
        profissional_ids: [profissionalId],
      });
    } else {
      const ids = Array.isArray(paciente.profissional_ids) ? paciente.profissional_ids : [];
      const precisaVincular = !ids.includes(profissionalId);
      const precisaConsentir = consentimento && !paciente.consentimento_lgpd_em;
      const atualizacaoPaciente: Record<string, any> = {
        nome_completo: nome,
        telefone,
        email,
        user_id: user.id,
        ...(cpf ? { cpf } : {}),
        ...(rg ? { rg } : {}),
        ...(endereco ? { endereco } : {}),
        ...(dataNascimento ? { data_nascimento: dataNascimento } : {}),
        ...(objetivo ? { objetivo } : {}),
        ...(alergias ? { alergias } : {}),
        ...(medicamentos ? { medicamentos } : {}),
        ...(observacoes ? { observacoes } : {}),
        ...(historico ? { historico } : {}),
        ...(precisaVincular ? { profissional_ids: [...ids, profissionalId] } : {}),
        ...(precisaConsentir ? { consentimento_lgpd_em: agora } : {}),
      };
      pacienteFinal = await base44.asServiceRole.entities.Paciente.update(paciente.id, atualizacaoPaciente);
    }

    if (consentimento && !pacienteFinal?.consentimento_lgpd_em) {
      return Response.json({ error: 'É necessário aceitar o termo de consentimento LGPD.' }, { status: 400 });
    }

    const consulta = await base44.asServiceRole.entities.Consulta.create({
      paciente_id: pacienteFinal.id,
      paciente_nome: nome,
      paciente_telefone: telefone,
      profissional_id: profissional.id,
      profissional_nome: profissional.nome_completo,
      tipo_consulta: servico.nome,
      data,
      horario,
      duracao_minutos: Number(servico.duracao_minutos || 30),
      modalidade,
      status: 'AGUARDANDO_PAGAMENTO',
      valor,
      created_by_id: user.id,
    });

    if (consulta?.created_by_id !== user.id) {
      await base44.asServiceRole.entities.Consulta.update(consulta.id, { created_by_id: user.id });
    }

    // Ocupa o horário no Google Calendar da clínica; se falhar, o agendamento continua válido.
    await criarEventoReserva(base44, consulta).catch(() => null);

    return Response.json({ consulta });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}