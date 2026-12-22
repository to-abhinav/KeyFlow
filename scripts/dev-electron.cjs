const { spawn } = require('child_process');
const path = require('path');

const viteCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const electronCmd = process.platform === 'win32'
  ? path.join(__dirname, '..', 'node_modules', '.bin', 'electron.cmd')
  : path.join(__dirname, '..', 'node_modules', '.bin', 'electron');

const vite = spawn(viteCmd, ['vite', '--port', '5173', '--strictPort'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

let electronProc = null;
let started = false;

function waitAndLaunchElectron() {
  const http = require('http');
  const timer = setInterval(() => {
    const req = http.get('http://localhost:5173', () => {
      if (started) return;
      started = true;
      clearInterval(timer);
      const electronEnv = { ...process.env, VITE_DEV_SERVER_URL: 'http://localhost:5173' };
      delete electronEnv.ELECTRON_RUN_AS_NODE;
      electronProc = spawn(electronCmd, ['.'], {
        stdio: 'inherit',
        shell: process.platform === 'win32',
        env: electronEnv,
      });
      electronProc.on('close', () => {
        vite.kill();
        process.exit(0);
      });
    });
    req.on('error', () => {
      // keep polling
    });
    req.end();
  }, 400);
}

waitAndLaunchElectron();

process.on('SIGINT', () => {
  if (electronProc) electronProc.kill();
  vite.kill();
  process.exit(0);
});
