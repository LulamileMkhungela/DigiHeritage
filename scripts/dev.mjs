// Runs the sync server (8787, demo auto-approve) and the Vite dev server (5173) together.
import { spawn } from 'node:child_process';

const procs = [
  spawn('node', ['--watch', 'server/index.mjs'], { stdio: 'inherit', env: { ...process.env, DH_AUTO_APPROVE: '1', DH_CUSTODIAN_TOKEN: process.env.DH_CUSTODIAN_TOKEN ?? 'dev-custodian' } }),
  spawn('npm', ['--prefix', 'app', 'run', 'dev'], { stdio: 'inherit' }),
];
const stop = () => procs.forEach((p) => p.kill('SIGTERM'));
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
procs.forEach((p) => p.on('exit', (code) => { if (code) { stop(); process.exit(code); } }));
