import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const configPath = path.join(root, 'capacitor.config.json');
const originalRaw = fs.readFileSync(configPath, 'utf8');
const serverUrl = (process.env.CAPACITOR_SERVER_URL || '').trim();

if (serverUrl) {
  const cfg = JSON.parse(originalRaw);
  cfg.server = {
    url: serverUrl,
    cleartext: serverUrl.startsWith('http://'),
  };
  fs.writeFileSync(configPath, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
}

try {
  const args = process.argv.slice(2);
  const res = spawnSync('npx', ['cap', 'sync', ...args], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (res.status !== 0) {
    process.exit(res.status || 1);
  }
} finally {
  if (serverUrl) {
    fs.writeFileSync(configPath, originalRaw, 'utf8');
  }
}
