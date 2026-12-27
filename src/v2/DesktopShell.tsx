import { useEffect } from 'react';
import { emptySession } from '../v3/schema.ts';
import { cancelDesktop, type DesktopContext } from './desktop.ts';
import { V2_STORAGE_KEY } from './storage.ts';

/** Seeds the existing four-screen UI with the launch idea before its first render. */
export function prepareDesktopLaunch(context: DesktopContext | null): DesktopContext | null {
  if (!context) return null;
  const idea = context.idea.trim();
  if (!idea) return context;
  try {
    const base = emptySession();
    const session = {
      ...base,
      look: { reference: 'raycast', accentFrom: null },
      build: { ...base.build, tool: 'opencode' },
    };
    window.localStorage.setItem(
      V2_STORAGE_KEY,
      JSON.stringify({ raw: idea, session, dial: 5, ready: false, scopeText: '', source: { kind: 'local' }, questions: [] }),
    );
  } catch {
    // Storage blocked: the window still opens, without prefill.
  }
  return context;
}

/**
 * Adds the fallback label and the Cancel action to the existing first screen without changing its layout.
 * The Cancel button writes .vortex/CANCELLED through the desktop shell and starts no build.
 */
export function DesktopChrome({ context }: { context: DesktopContext | null }) {
  useEffect(() => {
    if (!context || (!context.canCancel && context.shell !== 'electron-fallback')) return;
    const ensure = () => {
      const head = document.querySelector('.simple-head');
      if (context.shell === 'electron-fallback' && head && !head.querySelector('.simple-shelllabel')) {
        const label = document.createElement('span');
        label.className = 'simple-shelllabel';
        label.textContent = 'Electron fallback';
        const brand = head.querySelector('.v2-brand');
        if (brand && brand.nextSibling) head.insertBefore(label, brand.nextSibling);
        else head.appendChild(label);
      }
      const actions = document.querySelector('.simple-actions');
      if (context.canCancel && actions && !actions.querySelector('#simple-cancel')) {
        const button = document.createElement('button');
        button.type = 'button';
        button.id = 'simple-cancel';
        button.className = 'v2-btn v2-btn--ghost';
        button.textContent = 'Cancel';
        button.addEventListener('click', () => cancelDesktop(context));
        actions.appendChild(button);
      }
    };
    ensure();
    const observer = new MutationObserver(ensure);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [context]);
  return null;
}
