import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { vincularProfissionalPorEmail } from '../../shared/usuarios.ts';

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

    // Cadastro público fica pendente (inativo) até o administrador aprovar.
    const ehAdmin = user?.role === 'admin';
    const dados: Record<string, any> = { ativo: ehAdmin, codigo_indicacao: gerarCodigo(nome) };
    CAMPOS.forEach((campo) => {
      if (body[campo] !== undefined && body[campo] !== null) dados[campo] = String(body[campo]);
    });
    if (Array.isArray(body.documentos)) {
      dados.documentos = body.documentos
        .filter((d) => d && d.file_uri)
        .map((d) => ({ nome: String(d.nome || 'documento.pdf'), file_uri: String(d.file_uri) }));
    }

    const digitos = (v: unknown) => String(v || '').replace(/\D/g, '');
    const cpfNovo = digitos(dados.cpf);
    const emailNovo = String(dados.email || '').trim().toLowerCase();

    const existentes = await base44.asServiceRole.entities.Profissional.list();
    const duplicado = existentes.find((p: any) => {
      if (cpfNovo && digitos(p.cpf) === cpfNovo) return true;
      if (emailNovo && String(p.email || '').trim().toLowerCase() === emailNovo) return true;
      return false;
    });
    if (duplicado) {
      // Para o público, a resposta não revela se o CPF ou e-mail já existe.
      if (!ehAdmin) return Response.json({ ok: true });
      return Response.json(
        { error: `Já existe um profissional cadastrado com esse CPF ou e-mail (${duplicado.nome_completo}).` },
        { status: 409 }
      );
    }

    const criado = await base44.asServiceRole.entities.Profissional.create(dados);
    if (!ehAdmin) return Response.json({ ok: true });

    const usuarioVinculado = await vincularProfissionalPorEmail(base44, dados.email, criado.id).catch(() => false);
    return Response.json({ id: criado.id, codigo_indicacao: criado.codigo_indicacao, usuario_vinculado: usuarioVinculado });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}