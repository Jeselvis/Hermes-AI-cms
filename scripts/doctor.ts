import 'dotenv/config';
import { existsSync } from 'node:fs';

interface Check { name: string; pass: boolean; detail?: string }
const checks: Check[] = [];

function check(name: string, pass: boolean, detail?: string) {
  checks.push({ name, pass, detail });
}

const nodeVersion = process.version;
const major = parseInt(nodeVersion.slice(1), 10);
check('Node >= 20', major >= 20, nodeVersion);

check('.env exists', existsSync('.env'), 'Copy .env.example to .env');
check('.data dir', existsSync('.data'), 'Created automatically on first run');
check('node_modules exists', existsSync('node_modules'), 'Run npm install');
check('better-sqlite3 installed', existsSync('node_modules/better-sqlite3'), 'Run npm install');
check('tsx installed', existsSync('node_modules/.bin/tsx'), 'Run npm install');
check('vite installed', existsSync('node_modules/.bin/vite'), 'Run npm install');

const envVars = ['CMS_STORAGE_LEVEL', 'MAIN_APP_PORT', 'DISPLAY_APP_PORT'];
for (const key of envVars) {
  check(`env: ${key}`, !!process.env[key], process.env[key] ?? 'not set');
}

if (process.env.NODE_ENV === 'production' && process.env.CMS_DEV_LOGIN === 'true') {
  check('Dev login disabled in prod', false, 'CMS_DEV_LOGIN must not be true in production');
} else {
  check('Dev login safety', true);
}

let allPassed = true;
for (const c of checks) {
  const icon = c.pass ? '✓' : '✗';
  const detail = c.detail ? `  (${c.detail})` : '';
  console.log(`${icon} ${c.name}${detail}`);
  if (!c.pass) allPassed = false;
}

if (!allPassed) {
  console.log('\nFix items above, then re-run npm run doctor');
  process.exit(1);
} else {
  console.log('\nAll checks passed.');
}
