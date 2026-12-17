import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const CAMPOS = ['nome_completo', 'foto_url', 'telefone', 'email', 'cpf', 'rg', 'endereco', 'data_nascimento', 'objetivo', 'alergias', 'medicamentos', 'observacoes', 'historico'];

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));

    const nome = String(body.nome_completo || '').trim();
    const telefone = String(body.telefone || '').trim();
    if (!nome) return Response.json({ error: 'nome_completo é obrigatório' }, { status: 400 });
    if (!telefone) return Response.json({ error: 'telefone é obrigatório' }, { status: 400 });

    const dados = {};
    CAMPOS.forEach((campo) => {
      if (body[campo] !== undefined && body[campo] !== null && body[campo] !== '') {
        dados[campo] = String(body[campo]);
      }
    });

    const criado = await base44.asServiceRole.entities.Paciente.create(dados);

    return Response.json({ id: criado.id });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}