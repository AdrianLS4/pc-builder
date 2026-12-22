import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { AuthProvider } from './context/AuthContext.tsx';
import { NotificationProvider } from './context/NotificationContext.tsx';
import { LoadingOverlayProvider } from './context/LoadingOverlayContext.tsx';
import { ToastViewport } from './components/common/ToastViewport.tsx';
import { MundoIreLoader } from './components/common/MundoIreLoader.tsx';

createRoot(document.getElementById('root')!).render(
  <AuthProvider>
    <NotificationProvider>
      <LoadingOverlayProvider>
        <App />
        <ToastViewport />
        <MundoIreLoader />
      </LoadingOverlayProvider>
    </NotificationProvider>
  </AuthProvider>
);
