import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import RealtimeDataSync from '@/components/RealtimeDataSync';
// Add page imports here
import Layout from '@/components/Layout';
import Home from './pages/Home';
import Relatorios from './pages/Relatorios';
import Agendamento from './pages/Agendamento';
import AgendaNutricionista from './pages/AgendaNutricionista';
import MeuConsultorio from './pages/MeuConsultorio';
import ListaPacientes from './pages/ListaPacientes';
import CadastroPaciente from './pages/CadastroPaciente';
import FichaPaciente from './pages/FichaPaciente';
import EditarPaciente from './pages/EditarPaciente';
import EditarProfissional from './pages/EditarProfissional';
import CadastroProfissional from './pages/CadastroProfissional';
import ListaProfissionais from './pages/ListaProfissionais';
import PaymentReturn from './pages/PaymentReturn';
import Pagamentos from './pages/Pagamentos';
import CentralMensagens from './pages/CentralMensagens';
import Receitas from './pages/Receitas';
import ReceitaDetalhe from './pages/ReceitaDetalhe';
import Comprovantes from './pages/Comprovantes';
import Configuracoes from './pages/Configuracoes';
import UsuariosPermissoes from './pages/UsuariosPermissoes';
import Pendencias from './pages/Pendencias';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Mfa from './pages/Mfa';
import Indicacao from './pages/Indicacao';
import PortalPaciente from './pages/PortalPaciente';
import AnamneseNutricional from './pages/AnamneseNutricional';
import ConvitePaciente from './pages/ConvitePaciente';
import SejaProfissional from './pages/SejaProfissional';
import SejaPaciente from './pages/SejaPaciente';
import ValidarComprovante from './pages/ValidarComprovante';
import RoleGuard from '@/components/RoleGuard';
import OAuthConsent from '@/pages/OAuthConsent';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <Routes>
      {/* Add your page Route elements here */}
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/agendar" element={<RoleGuard allowedRoles={["admin", "recepcao", "paciente"]}><Agendamento /></RoleGuard>} />
        <Route path="/agenda" element={<RoleGuard allowedRoles={["admin", "profissional", "recepcao"]}><AgendaNutricionista /></RoleGuard>} />
        <Route path="/consultorio" element={<RoleGuard allowedRoles={["profissional"]}><MeuConsultorio /></RoleGuard>} />
        <Route path="/pacientes" element={<RoleGuard allowedRoles={["admin", "profissional", "recepcao"]}><ListaPacientes /></RoleGuard>} />
        <Route path="/cadastro" element={<RoleGuard allowedRoles={["admin", "recepcao", "profissional"]}><CadastroPaciente /></RoleGuard>} />
        <Route path="/paciente/:id" element={<RoleGuard allowedRoles={["admin", "profissional", "recepcao"]}><FichaPaciente /></RoleGuard>} />
        <Route path="/paciente/:id/editar" element={<RoleGuard allowedRoles={["admin", "profissional", "recepcao"]}><EditarPaciente /></RoleGuard>} />
        <Route path="/profissionais" element={<RoleGuard allowedRoles={["admin", "recepcao", "profissional"]}><ListaProfissionais /></RoleGuard>} />
        <Route path="/cadastro-profissional" element={<RoleGuard allowedRoles={["admin"]}><CadastroProfissional /></RoleGuard>} />
        <Route path="/profissionais/:id/editar" element={<RoleGuard allowedRoles={["admin"]}><EditarProfissional /></RoleGuard>} />
        <Route path="/pagamentos" element={<RoleGuard allowedRoles={["admin", "recepcao"]}><Pagamentos /></RoleGuard>} />
        <Route path="/mensagens" element={<RoleGuard allowedRoles={["admin", "recepcao"]}><CentralMensagens /></RoleGuard>} />
        <Route path="/receitas" element={<RoleGuard allowedRoles={["admin", "profissional"]}><Receitas /></RoleGuard>} />
        <Route path="/receita/:id" element={<RoleGuard allowedRoles={["admin", "profissional"]}><ReceitaDetalhe /></RoleGuard>} />
        <Route path="/comprovantes" element={<RoleGuard allowedRoles={["admin", "recepcao", "profissional"]}><Comprovantes /></RoleGuard>} />
        <Route path="/configuracoes" element={<RoleGuard allowedRoles={["admin"]}><Configuracoes /></RoleGuard>} />
        <Route path="/usuarios" element={<RoleGuard allowedRoles={["admin"]}><UsuariosPermissoes /></RoleGuard>} />
        <Route path="/relatorios" element={<RoleGuard allowedRoles={["admin"]}><Relatorios /></RoleGuard>} />
        <Route path="/pendencias" element={<RoleGuard allowedRoles={["admin"]}><Pendencias /></RoleGuard>} />
        <Route path="/portal" element={<PortalPaciente />} />
        <Route path="/anamnese" element={<AnamneseNutricional />} />
        <Route path="/convite" element={<RoleGuard allowedRoles={["profissional", "admin"]}><ConvitePaciente /></RoleGuard>} />
      </Route>
      <Route path="/indicacao/:codigo" element={<Indicacao />} />
      <Route path="/seja-profissional" element={<SejaProfissional />} />
      <Route path="/seja-paciente" element={<SejaPaciente />} />
      <Route path="/validar/:codigo" element={<ValidarComprovante />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/mfa" element={<Mfa />} />
      <Route path="/oauth/consent" element={<OAuthConsent />} />
      <Route path="/pagamento/sucesso" element={<PaymentReturn status="sucesso" />} />
      <Route path="/pagamento/falha" element={<PaymentReturn status="falha" />} />
      <Route path="/pagamento/pendente" element={<PaymentReturn status="pendente" />} />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <RealtimeDataSync />
          <ScrollToTop />
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App