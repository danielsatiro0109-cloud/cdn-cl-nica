import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { idProfissional } from '../../shared/usuarios.ts';

const primeiro = (resultado) => (Array.isArray(resultado) ? resultado[0] : resultado?.items?.[0]) || null;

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
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'profissional') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const email = String(user.email || '').trim();

    const idAtual = idProfissional(user);

    let profissional = idAtual
      ? await base44.asServiceRole.entities.Profissional
          .get(idAtual)
          .catch((e) => (e.status === 404 ? null : Promise.reject(e)))
      : null;

    if (!profissional && email) {
      const encontrados = await base44.asServiceRole.entities.Profissional.filter({ email });
      const lista = Array.isArray(encontrados) ? encontrados : (encontrados?.items || []);
      profissional = lista.find((p) => p.ativo !== false) || null;
      if (!profissional && lista.length) {
        return Response.json({ error: 'Seu cadastro aguarda aprovação.' }, { status: 403 });
      }
    }

    // Cadastro do profissional criado automaticamente no primeiro acesso, vinculado pelo e-mail.
    if (!profissional && email) {
      profissional = await base44.asServiceRole.entities.Profissional.create({
        nome_completo: String(user.full_name || '').trim() || email,
        email,
        ativo: true,
        codigo_indicacao: gerarCodigo(user.full_name || email),
      });
    }

    if (!profissional) {
      return Response.json({ error: 'Cadastro do profissional não encontrado.' }, { status: 404 });
    }

    if (idAtual !== profissional.id) {
      await base44.asServiceRole.entities.User.update(user.id, { profissional_id: profissional.id }).catch(() => null);
    }

    const resultado = await base44.asServiceRole.entities.Consulta.filter(
      { profissional_id: profissional.id },
      { sort: 'data', limit: 500 }
    );
    const consultas = Array.isArray(resultado) ? resultado : resultado?.items || [];

    return Response.json({ profissional, consultas });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}