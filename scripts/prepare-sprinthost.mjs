import fs from 'node:fs';
import path from 'node:path';
import {build} from 'esbuild';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const outDir = path.join(root, 'sprinthost-deploy');

if (!fs.existsSync(distDir)) {
  console.error('Missing dist/ folder. Run "npm run build" first.');
  process.exit(1);
}

fs.rmSync(outDir, {recursive: true, force: true});
fs.mkdirSync(outDir, {recursive: true});

// 1. Copy compiled frontend (dist/), excluding chat attachments if present
fs.cpSync(distDir, path.join(outDir, 'dist'), {
  recursive: true,
  filter: (src) => !src.replace(/\\/g, '/').includes('/assets/aistudio'),
});

// 2. Copy event photos referenced by /src/assets/images/...
const srcImages = path.join(root, 'src', 'assets', 'images');
if (fs.existsSync(srcImages)) {
  const destImages = path.join(outDir, 'dist', 'src', 'assets', 'images');
  fs.mkdirSync(destImages, {recursive: true});
  fs.cpSync(srcImages, destImages, {recursive: true});
}

// 3. Bundle Node.js server into a single zero-dependency CJS executable (app.cjs)
await build({
  entryPoints: [path.join(root, 'server.ts')],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node18',
  outfile: path.join(outDir, 'app.cjs'),
  external: ['vite', 'node:sqlite', 'pg-native'],
  define: {
    'process.env.NODE_ENV': '"production"',
  },
  logLevel: 'info',
});

// 4. Write minimal package.json for Sprinthost Node.js runner
fs.writeFileSync(
  path.join(outDir, 'package.json'),
  JSON.stringify(
    {
      name: 'placefest-portal',
      version: '1.0.0',
      private: true,
      main: 'app.cjs',
      scripts: {
        start: 'node app.cjs',
      },
    },
    null,
    2,
  ) + '\n',
  'utf8',
);

// 5. Write starter .env so opening the site automatically launches the Web Setup Wizard
fs.writeFileSync(
  path.join(outDir, '.env'),
  [
    '# PlaceFest — стартовая конфигурация для Sprinthost.ru',
    '# После заполнения формы установки в браузере этот файл обновится автоматически.',
    'NODE_ENV="production"',
    'SETUP_REQUIRED="true"',
    '',
  ].join('\n'),
  'utf8',
);

// 6. Copy concise instruction file into the deploy folder too
const guidePath = path.join(root, 'INSTALL_SPRINTHOST.md');
if (fs.existsSync(guidePath)) {
  fs.copyFileSync(guidePath, path.join(outDir, 'INSTALL_SPRINTHOST.md'));
}

console.log('\nГотово! Содержимое папки sprinthost-deploy/ можно загружать на Sprinthost.ru.');
