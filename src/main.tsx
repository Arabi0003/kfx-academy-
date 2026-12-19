import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './app/App';
import AuthProvider from './app/AuthProvider';
import './styles/variables.css';
import './styles/global.css';
import './styles/animations.css';
import './styles/components.css';
import './styles/sections.css';
import './styles/responsive.css';
import './styles/refine.css';
import './styles/layers.css';
import './styles/nav.css';
import './styles/light.css';

import './styles/kfx-white.css';
import './styles/kfx-speed.css';
createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
