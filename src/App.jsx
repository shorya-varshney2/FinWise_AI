import { BrowserRouter } from 'react-router-dom';
import { FinanceProvider } from './context/FinanceContext';
import { AuthProvider } from './context/AuthContext';
import { PlansProvider } from './context/PlansContext';
import { SettingsProvider } from './context/SettingsContext';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AuthProvider>
        <SettingsProvider>
          <FinanceProvider>
            <PlansProvider>
              <AppRoutes />
            </PlansProvider>
          </FinanceProvider>
        </SettingsProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
