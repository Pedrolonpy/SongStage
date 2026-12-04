/**
 * Generates a clean release archive `SongStage-clean.zip` excluding node_modules,
 * .next, .git, .env*, local SQLite databases, logs, and user uploads.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const OUT_ZIP = path.join(ROOT, 'SongStage-clean.zip');

const EXCLUDED_DIRS = new Set([
  'node_modules',
  '.next',
  'out',
  '.git',
  'data',
  '_ref',
  '.vercel',
  '.playwright-mcp',
  'coverage',
]);

function shouldExclude(relPath, isDir) {
  const normalized = relPath.replace(/\\/g, '/');
  const base = path.basename(normalized);

  if (isDir) {
    return EXCLUDED_DIRS.has(base);
  }

  if (base === '.env' || (base.startsWith('.env.') && base !== '.env.example')) return true;
  if (/\.(db|db-wal|db-shm|sqlite|sqlite3|log|har|zip|tsbuildinfo)$/i.test(base)) return true;
  if (normalized.startsWith('public/uploads/') && base !== '.gitkeep') return true;
  return false;
}

function copyFiltered(srcDir, dstDir, relBase = '') {
  fs.mkdirSync(dstDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
    if (shouldExclude(rel, entry.isDirectory())) continue;
    const srcPath = path.join(srcDir, entry.name);
    const dstPath = path.join(dstDir, entry.name);
    if (entry.isDirectory()) {
      copyFiltered(srcPath, dstPath, rel);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'songstage-pack-'));
const stageDir = path.join(tmpRoot, 'SongStage');

try {
  console.log('Preparing clean SongStage snapshot...');
  copyFiltered(ROOT, stageDir);

  if (fs.existsSync(OUT_ZIP)) fs.unlinkSync(OUT_ZIP);

  if (process.platform === 'win32') {
    execFileSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-Command',
        `Compress-Archive -Path "${stageDir}\\*" -DestinationPath "${OUT_ZIP}" -Force`,
      ],
      { stdio: 'inherit' },
    );
  } else {
    execFileSync('zip', ['-r', '-q', OUT_ZIP, '.'], { cwd: stageDir, stdio: 'inherit' });
  }

  const sizeMb = (fs.statSync(OUT_ZIP).size / (1024 * 1024)).toFixed(2);
  console.log(`Created ${OUT_ZIP} (${sizeMb} MB)`);
} finally {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
}
