import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './components/Layout';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
