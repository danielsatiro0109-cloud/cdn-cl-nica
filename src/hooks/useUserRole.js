import { useAuth } from '@/lib/AuthContext';

export function useUserRole() {
  const { user } = useAuth();
  const role = user?.role || 'paciente';
  const profissionalId = user?.data?.profissional_id || user?.profissional_id;
  const ativo = user?.data?.ativo ?? user?.ativo ?? true;

  const isAdmin = role === 'admin';
  const isProfissional = role === 'profissional';
  const isRecepcao = role === 'recepcao';
  const isPaciente = role === 'paciente';

  const canManageUsers = isAdmin;
  const canAccessSettings = isAdmin;
  const canSeePayments = isAdmin || isRecepcao;
  const canSeeAllProfessionals = isAdmin || isRecepcao;
  const canManageProfessionals = isAdmin;
  const canSeePendencias = isAdmin;
  const canSeeComprovantes = isAdmin || isRecepcao || isProfissional;
  const canSeeAgenda = isAdmin || isRecepcao || isProfissional;
  const canSeePacientes = isAdmin || isRecepcao || isProfissional;

  return {
    user, role, profissionalId, ativo,
    isAdmin, isProfissional, isRecepcao, isPaciente,
    canManageUsers, canAccessSettings, canSeePayments,
    canSeeAllProfessionals, canManageProfessionals,
    canSeePendencias, canSeeComprovantes, canSeeAgenda, canSeePacientes,
  };
}