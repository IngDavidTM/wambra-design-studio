import React from 'react';
import { renderToString } from 'react-dom/server';
import App from './App';

/**
 * Server-Side Rendering entry point used during production build
 * to pre-render full crawlable HTML into dist/index.html for SEO & instant FCP.
 */
export function render() {
  return renderToString(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}
