import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { contaDesativada } from '../../shared/usuarios.ts';

// Vitrine para usuários logados: apenas campos públicos (sem CPF, RG, Pix ou documentos).
export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: any) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    if (contaDesativada(user)) return Response.json({ error: 'Seu acesso está desativado.' }, { status: 403 });

    const encontrados = await base44.asServiceRole.entities.Profissional.filter({ ativo: true });
    const lista = Array.isArray(encontrados) ? encontrados : (encontrados?.items || []);
    return Response.json({
      profissionais: lista.map((p: any) => ({
        id: p.id,
        nome_completo: p.nome_completo,
        especialidade: p.especialidade,
        bio: p.bio,
        foto_url: p.foto_url,
      })),
    });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
