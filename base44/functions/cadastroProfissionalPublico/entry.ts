import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { vincularUsuario } from '../../shared/usuarios.ts';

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

    const dados: Record<string, any> = { ativo: true, codigo_indicacao: gerarCodigo(nome) };
    CAMPOS.forEach((campo) => {
      if (body[campo] !== undefined && body[campo] !== null) dados[campo] = String(body[campo]);
    });
    if (body.valor_consulta) dados.valor_consulta = Number(body.valor_consulta);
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
      return Response.json(
        { error: `Já existe um profissional cadastrado com esse CPF ou e-mail (${duplicado.nome_completo}).` },
        { status: 409 }
      );
    }

    const criado = await base44.asServiceRole.entities.Profissional.create(dados);

    // Quem se cadastra entra direto em Usuários do app, com o papel e o vínculo das regras de acesso.
    let usuarioVinculado = false;
    if (user && (!user.role || user.role === 'user')) {
      await base44.asServiceRole.entities.User.update(user.id, {
        role: 'profissional',
        data: { ...(user.data || {}), profissional_id: criado.id },
      });
      usuarioVinculado = true;
    } else {
      const usuario = await vincularUsuario(base44, {
        email: dados.email,
        role: 'profissional',
        dados: { profissional_id: criado.id },
      }).catch(() => null);
      usuarioVinculado = !!usuario;
    }

    return Response.json({ id: criado.id, codigo_indicacao: criado.codigo_indicacao, usuario_vinculado: usuarioVinculado });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}