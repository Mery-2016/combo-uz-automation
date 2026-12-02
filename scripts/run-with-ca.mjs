import { spawn } from 'node:child_process';

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error('Usage: node scripts/run-with-ca.mjs <cmd> [args...]');
  process.exit(1);
}

const existingOpts = process.env.NODE_OPTIONS || '';
if (!existingOpts.includes('--use-system-ca')) {
  process.env.NODE_OPTIONS = [existingOpts, '--use-system-ca'].filter(Boolean).join(' ');
}

const [cmd, ...cmdArgs] = args;
const child = spawn(cmd, cmdArgs, {
  stdio: 'inherit',
  shell: true,
  env: process.env,
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
  } else {
    process.exit(code ?? 0);
  }
});
