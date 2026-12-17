import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Descobre o papel do usuário a partir do cadastro de paciente ou profissional.
export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const email = String(body.email || '').trim().toLowerCase();
    if (!email) return Response.json({ role: null });

    const pacientes = await base44.asServiceRole.entities.Paciente.list();
    const paciente = pacientes.find((p: any) => String(p.email || '').trim().toLowerCase() === email);
    if (paciente) return Response.json({ role: 'paciente' });

    const profissionais = await base44.asServiceRole.entities.Profissional.list();
    const profissional = profissionais.find((p: any) => String(p.email || '').trim().toLowerCase() === email);
    if (profissional) return Response.json({ role: 'profissional', profissional_id: profissional.id });

    return Response.json({ role: null });
  } catch (error: any) {
    return Response.json({ role: null, error: error.message }, { status: 500 });
  }
}