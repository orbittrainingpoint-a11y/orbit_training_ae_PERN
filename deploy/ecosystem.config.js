// PM2 process file. Run from the repo root:  pm2 start deploy/ecosystem.config.js
// Names are prefixed orbit-ae-* so they never clash with other apps on the shared VPS.
// Ports: override with ORBIT_WEB_PORT / ORBIT_API_PORT if 3010 / 4010 are taken.
// The API port must also match API_URL in apps/web/.env and the Apache vhost.
const path = require('path');
const root = path.resolve(__dirname, '..');

const WEB_PORT = process.env.ORBIT_WEB_PORT || '3010';
const API_PORT = process.env.ORBIT_API_PORT || '4010';

module.exports = {
  apps: [
    {
      name: 'orbit-ae-api',
      cwd: path.join(root, 'apps/api'),
      script: 'src/server.js',
      env: { NODE_ENV: 'production', PORT: API_PORT, HOST: '127.0.0.1' },
      max_memory_restart: '500M',
    },
    {
      name: 'orbit-ae-web',
      cwd: path.join(root, 'apps/web'),
      script: path.join(root, 'node_modules/next/dist/bin/next'),
      // -H 127.0.0.1: only reachable through Apache, never directly from the internet
      args: `start -p ${WEB_PORT} -H 127.0.0.1`,
      env: { NODE_ENV: 'production' },
      max_memory_restart: '1G',
    },
  ],
};
