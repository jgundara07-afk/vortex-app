import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Extra hostnames for the preview proxy come from the process env (never committed).
const extraHosts = (process.env.VORTEX_ALLOWED_HOSTS ?? '')
  .split(',')
  .map((host) => host.trim())
  .filter(Boolean);
const allowedHosts = extraHosts.length > 0 ? extraHosts : undefined;

export default defineConfig({
  plugins: [react()],
  server: { host: '0.0.0.0', port: 3000, allowedHosts },
  preview: { host: '0.0.0.0', port: 4173, allowedHosts },
});
