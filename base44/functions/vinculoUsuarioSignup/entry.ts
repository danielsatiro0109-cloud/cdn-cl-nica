import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Descobre o papel do usuário a partir do cadastro de paciente ou profissional.
export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const email = String(body.email || '').trim().toLowerCase();
    if (!email) return Response.json({ role: null });

    const resultadoPacientes = await base44.asServiceRole.entities.Paciente.filter({ email }, { limit: 2 });
    const pacientes = Array.isArray(resultadoPacientes) ? resultadoPacientes : (resultadoPacientes?.items || []);
    if (pacientes.length > 1) {
      return Response.json({ role: 'paciente', paciente_id: '', profissional_id: '' });
    }
    const paciente = pacientes[0] || null;
    if (paciente) {
      const profissionalIds = Array.isArray(paciente.profissional_ids) ? paciente.profissional_ids : [];
      return Response.json({
        role: 'paciente',
        paciente_id: paciente.id,
        profissional_id: paciente.profissional_indicacao_id || (profissionalIds.length === 1 ? profissionalIds[0] : ''),
      });
    }

    const resultadoProfissionais = await base44.asServiceRole.entities.Profissional.filter({ email }, { limit: 2 });
    const profissionais = Array.isArray(resultadoProfissionais) ? resultadoProfissionais : (resultadoProfissionais?.items || []);
    const profissional = profissionais.length === 1 ? profissionais[0] : null;
    if (profissional) return Response.json({ role: 'profissional', profissional_id: profissional.id });

    return Response.json({ role: null });
  } catch (error: any) {
    return Response.json({ role: null, error: error.message }, { status: 500 });
  }
}