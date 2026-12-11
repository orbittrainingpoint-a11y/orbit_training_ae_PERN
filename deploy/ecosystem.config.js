// PM2 process file. Run from the repo root:  pm2 start deploy/ecosystem.config.js
// Each app reads its own .env (apps/api/.env, apps/web/.env) from its cwd.
const path = require('path');
const root = path.resolve(__dirname, '..');

module.exports = {
  apps: [
    {
      name: 'orbit-api',
      cwd: path.join(root, 'apps/api'),
      script: 'src/server.js',
      env: { NODE_ENV: 'production' },
      max_memory_restart: '500M',
    },
    {
      name: 'orbit-web',
      cwd: path.join(root, 'apps/web'),
      script: 'npm',
      args: 'start',
      env: { NODE_ENV: 'production' },
      max_memory_restart: '1G',
    },
  ],
};
