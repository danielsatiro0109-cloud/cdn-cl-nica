import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const CAMPOS = ['nome_completo', 'foto_url', 'especialidade', 'bio', 'rg', 'cpf', 'endereco', 'whatsapp', 'email', 'chave_pix'];

function gerarCodigo(nome) {
  const base = String(nome || '')
    .normalize('NFD')
    .replace(/[^a-zA-Z]/g, '')
    .slice(0, 4)
    .toLowerCase() || 'prof';
  return `${base}-${Math.random().toString(36).slice(2, 8)}`;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    const body = await req.json().catch(() => ({}));

    const nome = String(body.nome_completo || '').trim();
    if (!nome) return Response.json({ error: 'nome_completo é obrigatório' }, { status: 400 });

    const dados = { ativo: true, codigo_indicacao: gerarCodigo(nome) };
    CAMPOS.forEach((campo) => {
      if (body[campo] !== undefined && body[campo] !== null) dados[campo] = String(body[campo]);
    });
    if (body.valor_consulta) dados.valor_consulta = Number(body.valor_consulta);
    if (Array.isArray(body.documentos)) {
      dados.documentos = body.documentos
        .filter((d) => d && d.file_uri)
        .map((d) => ({ nome: String(d.nome || 'documento.pdf'), file_uri: String(d.file_uri) }));
    }

    const criado = await base44.asServiceRole.entities.Profissional.create(dados);

    // Quem se cadastra pelo link entra como profissional da clínica.
    if (user && (!user.role || user.role === 'user')) {
      await base44.asServiceRole.entities.User.update(user.id, {
        role: 'profissional',
        data: { ...(user.data || {}), profissional_id: criado.id },
      });
    }

    return Response.json({ id: criado.id, codigo_indicacao: criado.codigo_indicacao });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}