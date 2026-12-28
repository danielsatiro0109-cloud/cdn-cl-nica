import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { vincularUsuario } from '../../shared/usuarios.ts';

const CAMPOS = ['nome_completo', 'foto_url', 'telefone', 'email', 'cpf', 'rg', 'endereco', 'data_nascimento', 'objetivo', 'alergias', 'medicamentos', 'observacoes', 'historico'];
const lista = (r: any): any[] => Array.isArray(r) ? r : (r?.items || []);

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));

    const nome = String(body.nome_completo || '').trim();
    const telefone = String(body.telefone || '').trim();
    if (!nome) return Response.json({ error: 'nome_completo é obrigatório' }, { status: 400 });
    if (!telefone) return Response.json({ error: 'telefone é obrigatório' }, { status: 400 });

    const dados: Record<string, any> = {};
    CAMPOS.forEach((campo) => {
      if (body[campo] !== undefined && body[campo] !== null && body[campo] !== '') {
        dados[campo] = String(body[campo]);
      }
    });

    const codigoIndicacao = String(body.codigo_indicacao || '').trim();
    let profissionalId: string | null = null;
    if (codigoIndicacao) {
      const encontradosProf = await base44.asServiceRole.entities.Profissional.filter(
        { codigo_indicacao: codigoIndicacao },
        { limit: 2 },
      );
      const profissionais = lista(encontradosProf);
      if (profissionais.length !== 1) {
        return Response.json({ error: 'Link de indicação inválido ou não encontrado.' }, { status: 404 });
      }
      if (profissionais[0].ativo === false) {
        return Response.json({ error: 'Este profissional não está aceitando novos pacientes pelo link.' }, { status: 403 });
      }
      profissionalId = profissionais[0].id;
    }

    const digitos = (v: unknown) => String(v || '').replace(/\D/g, '');
    const cpfNovo = digitos(dados.cpf);
    const emailNovo = String(dados.email || '').trim().toLowerCase();

    const existentes = lista(await base44.asServiceRole.entities.Paciente.list());
    const porCpf = cpfNovo ? existentes.filter((p: any) => digitos(p.cpf) === cpfNovo) : [];
    const porEmail = emailNovo ? existentes.filter((p: any) => String(p.email || '').trim().toLowerCase() === emailNovo) : [];
    const correspondencias = [...new Map([...porCpf, ...porEmail].map((p: any) => [p.id, p])).values()];

    if (correspondencias.length > 1) {
      return Response.json({ error: 'CPF e e-mail já constam em cadastros diferentes. A equipe precisa conferir os dados.' }, { status: 409 });
    }

    let paciente = correspondencias[0] || null;
    if (paciente) {
      if (profissionalId && paciente.profissional_indicacao_id && paciente.profissional_indicacao_id !== profissionalId) {
        return Response.json({ error: 'Este cadastro já possui outro profissional de indicação vinculado. A equipe deve validar a alteração.' }, { status: 409 });
      }
      const ids = new Set(Array.isArray(paciente.profissional_ids) ? paciente.profissional_ids : []);
      if (profissionalId) ids.add(profissionalId);
      paciente = await base44.asServiceRole.entities.Paciente.update(paciente.id, {
        ...dados,
        profissional_ids: [...ids],
        ...(profissionalId ? { profissional_indicacao_id: paciente.profissional_indicacao_id || profissionalId } : {}),
      });
    } else {
      paciente = await base44.asServiceRole.entities.Paciente.create({
        ...dados,
        profissional_ids: profissionalId ? [profissionalId] : [],
        ...(profissionalId ? { profissional_indicacao_id: profissionalId } : {}),
      });
    }

    const usuario = await vincularUsuario(base44, {
      email: dados.email,
      role: 'paciente',
      dados: {
        paciente_id: paciente.id,
        ...(profissionalId ? { profissional_id: profissionalId } : {}),
      },
    }).catch(() => null);
    if (usuario && paciente.user_id !== usuario.id) {
      paciente = await base44.asServiceRole.entities.Paciente.update(paciente.id, { user_id: usuario.id });
    }

    return Response.json({
      id: paciente.id,
      usuario_vinculado: !!usuario,
      profissional_vinculado: !!profissionalId,
      cadastro_existente: correspondencias.length > 0,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}