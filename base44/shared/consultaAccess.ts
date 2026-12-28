export async function usuarioPodeAcessarConsulta(base44, user, consulta) {
  if (!user || !consulta) return false;

  // Mantém o acesso operacional já previsto para a equipe e para quem criou
  // diretamente o agendamento.
  if (['admin', 'recepcao', 'profissional'].includes(user.role)) return true;
  if (consulta.created_by_id && consulta.created_by_id === user.id) return true;

  const lista = (resultado) => Array.isArray(resultado) ? resultado : (resultado?.items || []);

  // O vínculo por user_id é a referência principal: o e-mail do cadastro
  // clínico pode ser diferente do e-mail usado para entrar no portal.
  const encontradosPorUsuario = await base44.asServiceRole.entities.Paciente.filter(
    { user_id: user.id },
    { limit: 2 },
  );
  const pacientesPorUsuario = lista(encontradosPorUsuario);
  if (pacientesPorUsuario.length > 1) return false;

  let paciente = pacientesPorUsuario[0] || null;

  // Compatibilidade com cadastros antigos ainda sem user_id.
  if (!paciente && user.email) {
    const encontradosPorEmail = await base44.asServiceRole.entities.Paciente.filter(
      { email: String(user.email).trim().toLowerCase() },
      { limit: 10 },
    );
    const email = String(user.email).trim().toLowerCase();
    const correspondentes = lista(encontradosPorEmail).filter(
      (item) => String(item.email || '').trim().toLowerCase() === email,
    );
    if (correspondentes.length > 1) return false;
    paciente = correspondentes[0] || null;
  }

  return Boolean(paciente?.id && consulta.paciente_id && consulta.paciente_id === paciente.id);
}
