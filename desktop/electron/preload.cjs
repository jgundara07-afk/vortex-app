// Exposes the launch context, one cancel action and one design-file save to the React UI.
const { contextBridge, ipcRenderer } = require('electron');

let context = {};
const prefix = '--vortex-context=';
const raw = process.argv.find((arg) => arg.startsWith(prefix));
if (raw) {
  try {
    context = JSON.parse(decodeURIComponent(raw.slice(prefix.length)));
  } catch {
    context = {};
  }
}

contextBridge.exposeInMainWorld('vortexDesktop', {
  idea: typeof context.idea === 'string' ? context.idea : '',
  cwd: typeof context.cwd === 'string' ? context.cwd : '',
  tool: typeof context.tool === 'string' ? context.tool : 'chat',
  out: typeof context.out === 'string' ? context.out : '.vortex',
  shell: 'electron-fallback',
  canCancel: true,
  cancel: () => ipcRenderer.send('vortex:cancel'),
  saveDesign: (markdown) => ipcRenderer.invoke('vortex:save-design', markdown),
});
