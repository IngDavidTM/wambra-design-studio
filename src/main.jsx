import React from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App';
import './styles/wambra.css';
import './styles/admin.css';

const container = document.getElementById('root');
const app = (
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Hydrate SSR pre-rendered HTML in production; mount freshly during Vite dev
const hasSSRMarkup =
  container &&
  container.firstElementChild !== null &&
  !container.innerHTML.trim().startsWith('<!--');

if (hasSSRMarkup) {
  hydrateRoot(container, app);
} else {
  createRoot(container).render(app);
}
