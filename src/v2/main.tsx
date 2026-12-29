import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Slice2App from './Slice2App.tsx';
import { DesktopChrome, prepareDesktopLaunch } from './DesktopShell.tsx';
import { readDesktopContext } from './desktop.ts';
import './v2.css';
import './desktop.css';
import './slice2.css';
import './slice3.css';
import './slice4.css';
import './slice5.css';
import './slice6.css';
import './slice0.css';

const desktop = prepareDesktopLaunch(readDesktopContext());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Slice2App />
    <DesktopChrome context={desktop} />
  </StrictMode>,
);
