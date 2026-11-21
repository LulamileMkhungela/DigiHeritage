import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { AppProvider } from './state/store';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import './styles.css';
import './mobile.css';
import './x-ui.css';

const theme = createTheme({ palette: { primary: { main: '#9b4b34', contrastText: '#ffffff' } }, typography: { fontFamily: '-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif', button: { textTransform: 'none', fontWeight: 700 } }, shape: { borderRadius: 12 } });

// Offline support: precache the app shell so it opens with no connection.
registerSW({ immediate: true });

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <AppProvider>
        <App />
      </AppProvider>
    </ThemeProvider>
  </React.StrictMode>,
);
