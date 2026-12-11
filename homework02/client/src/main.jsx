import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { AppProvider } from './state/AppStateContext.jsx';
import { ConsentProvider } from './state/ConsentContext.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppProvider>
      <ConsentProvider><App /></ConsentProvider>
    </AppProvider>
  </React.StrictMode>,
);
