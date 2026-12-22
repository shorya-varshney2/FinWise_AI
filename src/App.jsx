import { HashRouter } from 'react-router-dom';
import { FinanceProvider } from './context/FinanceContext';
import { AuthProvider } from './context/AuthContext';
import { PlansProvider } from './context/PlansContext';
import { SettingsProvider } from './context/SettingsContext';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <HashRouter>
      <AuthProvider>
        <SettingsProvider>
          <FinanceProvider>
            <PlansProvider>
              <AppRoutes />
            </PlansProvider>
          </FinanceProvider>
        </SettingsProvider>
      </AuthProvider>
    </HashRouter>
  );
}
