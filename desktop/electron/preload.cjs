// Exposes the launch context, cancel, DESIGN.md save and the slice 3 build bridge to the React UI.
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
  listHistory: () => ipcRenderer.invoke('vortex:history-list'),
  saveHistory: (project) => ipcRenderer.invoke('vortex:history-save', project),
  readHistory: (id) => ipcRenderer.invoke('vortex:history-read', id),
  doctor: () => ipcRenderer.invoke('vortex:doctor'),
  appShot: (projectDir) => ipcRenderer.invoke('vortex:app-shot', projectDir),
  folder: {
    check: (dir) => ipcRenderer.invoke('vortex:folder-check', dir),
    choose: () => ipcRenderer.invoke('vortex:folder-choose'),
    create: (parentDir, name) => ipcRenderer.invoke('vortex:folder-create', { parentDir, name }),
  },
  providers: {
    signIn: (id) => ipcRenderer.invoke('vortex:provider-signin', id),
  },
  build: {
    lanes: (customCommand) => ipcRenderer.invoke('vortex:build-lanes', customCommand || ''),
    start: (request) => ipcRenderer.invoke('vortex:build-start', request),
    stop: () => ipcRenderer.invoke('vortex:build-stop'),
    restore: (projectDir, turn) => ipcRenderer.invoke('vortex:snapshot-restore', { projectDir, turn }),
    history: (projectDir) => ipcRenderer.invoke('vortex:history', projectDir),
    exportAgent: (request) => ipcRenderer.invoke('vortex:export', request),
    finished: (projectDir, lane) => ipcRenderer.invoke('vortex:finished', { projectDir, lane }),
    readDesign: (projectDir) => ipcRenderer.invoke('vortex:read-design', projectDir),
    agents: (request) => ipcRenderer.invoke('vortex:agents', request),
    nextMoves: (request) => ipcRenderer.invoke('vortex:next-moves', request),
    queueMove: (request) => ipcRenderer.invoke('vortex:queue-move', request),
    composeEdit: (request) => ipcRenderer.invoke('vortex:edit-compose', request),
    readSent: (projectDir) => ipcRenderer.invoke('vortex:read-sent', projectDir),
    onEvent: (handler) => {
      const listener = (_event, payload) => handler(payload);
      ipcRenderer.on('vortex:build-event', listener);
      return () => ipcRenderer.removeListener('vortex:build-event', listener);
    },
  },
});
