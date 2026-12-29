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

const root = createRoot(document.getElementById('root')!);
const legacyV3 = new URLSearchParams(window.location.search).get('app') === 'v3';

if (legacyV3) {
  void Promise.all([import('../App.tsx'), import('../styles/v3.css')]).then(([{ default: LegacyApp }]) => {
    root.render(
      <StrictMode>
        <LegacyApp />
      </StrictMode>,
    );
  });
} else {
  const desktop = prepareDesktopLaunch(readDesktopContext());
  root.render(
    <StrictMode>
      <Slice2App />
      <DesktopChrome context={desktop} />
    </StrictMode>,
  );
}
