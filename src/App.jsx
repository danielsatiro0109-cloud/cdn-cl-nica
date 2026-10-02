import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
// Add page imports here
import Layout from '@/components/Layout';
import Home from './pages/Home';
import Agendamento from './pages/Agendamento';
import AgendaNutricionista from './pages/AgendaNutricionista';
import ListaPacientes from './pages/ListaPacientes';
import CadastroPaciente from './pages/CadastroPaciente';
import FichaPaciente from './pages/FichaPaciente';
import CadastroProfissional from './pages/CadastroProfissional';
import ListaProfissionais from './pages/ListaProfissionais';
import PaymentReturn from './pages/PaymentReturn';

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
        <Route path="/agendar" element={<Agendamento />} />
        <Route path="/agenda" element={<AgendaNutricionista />} />
        <Route path="/pacientes" element={<ListaPacientes />} />
        <Route path="/cadastro" element={<CadastroPaciente />} />
        <Route path="/paciente/:id" element={<FichaPaciente />} />
        <Route path="/profissionais" element={<ListaProfissionais />} />
        <Route path="/cadastro-profissional" element={<CadastroProfissional />} />
      </Route>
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
          <ScrollToTop />
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App