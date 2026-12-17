import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { vincularUsuario } from '../../shared/usuarios.ts';

const CAMPOS = ['nome_completo', 'foto_url', 'telefone', 'email', 'cpf', 'rg', 'endereco', 'data_nascimento', 'objetivo', 'alergias', 'medicamentos', 'observacoes', 'historico'];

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

    const digitos = (v: unknown) => String(v || '').replace(/\D/g, '');
    const cpfNovo = digitos(dados.cpf);
    const emailNovo = String(dados.email || '').trim().toLowerCase();

    const existentes = await base44.asServiceRole.entities.Paciente.list();
    const duplicado = existentes.find((p: any) => {
      if (cpfNovo && digitos(p.cpf) === cpfNovo) return true;
      if (emailNovo && String(p.email || '').trim().toLowerCase() === emailNovo) return true;
      return false;
    });
    if (duplicado) {
      return Response.json(
        { error: `Já existe um cadastro com esse CPF ou e-mail (${duplicado.nome_completo}).` },
        { status: 409 }
      );
    }

    const criado = await base44.asServiceRole.entities.Paciente.create(dados);

    // O cadastro já entra em Usuários do app, com o papel e o vínculo das regras de acesso.
    const usuario = await vincularUsuario(base44, {
      email: dados.email,
      role: 'paciente',
      dados: { paciente_id: criado.id },
    }).catch(() => null);

    return Response.json({ id: criado.id, usuario_vinculado: !!usuario });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}