#!/usr/bin/env node
const { spawnSync } = require('child_process');
const path = require('path');

const arg = process.argv[2];
const dbPath = arg || path.resolve(__dirname, '..', 'data', 'clinchrft.db');
console.log('Using DB:', dbPath);

const res = spawnSync('cargo', ['run', '--bin', 'merge_duplicate_categories'], {
  cwd: path.resolve(__dirname, '..', 'src-tauri'),
  env: { ...process.env, CLINCHRFT_DB_PATH: dbPath },
  stdio: 'inherit',
  shell: false,
});

if (res.error) {
  console.error('Failed to run cargo:', res.error);
  process.exit(1);
}
process.exit(res.status || 0);
