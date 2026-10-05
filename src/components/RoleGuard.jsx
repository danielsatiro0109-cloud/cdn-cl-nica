import React from 'react';
import { Navigate } from 'react-router-dom';
import { useUserRole } from '@/hooks/useUserRole';

export default function RoleGuard({ allowedRoles, children, redirectTo = '/' }) {
  const { role } = useUserRole();
  if (!allowedRoles.includes(role)) {
    return <Navigate to={redirectTo} replace />;
  }
  return children;
}