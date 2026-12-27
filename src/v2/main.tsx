import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import V2App from './App.tsx';
import { DesktopChrome, prepareDesktopLaunch } from './DesktopShell.tsx';
import { readDesktopContext } from './desktop.ts';
import './desktop.css';

const desktop = prepareDesktopLaunch(readDesktopContext());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <V2App />
    <DesktopChrome context={desktop} />
  </StrictMode>,
);
