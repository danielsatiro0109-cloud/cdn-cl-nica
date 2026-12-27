import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { contaDesativada } from '../../shared/usuarios.ts';

const ROLES = ['admin', 'profissional', 'recepcao', 'paciente'];

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') {
      return Response.json({ error: 'Apenas administradores podem alterar permissões.' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const userId = String(body.user_id || '').trim();
    if (!userId) return Response.json({ error: 'user_id é obrigatório' }, { status: 400 });

    const alvo = await base44.asServiceRole.entities.User
      .get(userId)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!alvo) return Response.json({ error: 'Usuário não encontrado' }, { status: 404 });

    const dados: Record<string, any> = {};

    if (body.role !== undefined && contaDesativada(alvo)) {
      return Response.json({ error: 'Ative o usuário antes de mudar o papel.' }, { status: 400 });
    }

    if (body.role !== undefined) {
      const role = String(body.role);
      if (!ROLES.includes(role)) return Response.json({ error: 'Papel inválido' }, { status: 400 });
      if (userId === user.id && role !== 'admin') {
        return Response.json({ error: 'Você não pode remover o seu próprio acesso de administrador.' }, { status: 400 });
      }
      dados.role = role;
    }

    // Ao tornar alguém profissional, vincula automaticamente o cadastro de mesmo e-mail.
    if (dados.role === 'profissional' && body.profissional_id === undefined) {
      const emailAlvo = String(alvo.email || '').trim().toLowerCase();
      if (emailAlvo) {
        const profissionais = await base44.asServiceRole.entities.Profissional.list();
        const vinculo = (profissionais || []).find(
          (p: any) => String(p.email || '').trim().toLowerCase() === emailAlvo
        );
        if (vinculo) {
          const atual = alvo.data && typeof alvo.data === 'object' ? alvo.data : {};
          dados.data = { ...atual, profissional_id: vinculo.id };
        }
      }
    }

    if (body.ativo !== undefined) {
      if (userId === user.id && !body.ativo) {
        return Response.json({ error: 'Você não pode desativar o seu próprio acesso.' }, { status: 400 });
      }
      dados.ativo = Boolean(body.ativo);
      // Desativar retira o papel, para que as regras de acesso dos dados também bloqueiem.
      if (!dados.ativo && alvo.role !== 'inativo') {
        dados.papel_anterior = alvo.role || 'paciente';
        dados.role = 'inativo';
      }
      if (dados.ativo && alvo.role === 'inativo') {
        const anterior = alvo.papel_anterior || alvo.data?.papel_anterior;
        dados.role = ROLES.includes(anterior) ? anterior : 'paciente';
      }
    }

    if (body.profissional_id !== undefined) {
      const atual = alvo.data && typeof alvo.data === 'object' ? alvo.data : {};
      const profId = String(body.profissional_id || '').trim();
      dados.data = { ...atual, profissional_id: profId || null };
    }

    if (Object.keys(dados).length === 0) {
      return Response.json({ error: 'Nada para atualizar' }, { status: 400 });
    }

    const atualizado = await base44.asServiceRole.entities.User.update(userId, dados);
    return Response.json({ ok: true, user: atualizado });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}