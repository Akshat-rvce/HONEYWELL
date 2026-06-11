const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const rootDir = __dirname;
const mlDir = path.join(rootDir, 'ml-service');
const serverDir = path.join(rootDir, 'server');
const clientDir = path.join(rootDir, 'client', 'vite-project');

function runCommand(cmd, args, options = {}) {
  return new Promise((resolve, reject) => {
    console.log(`Running: ${cmd} ${args.join(' ')} in ${options.cwd || rootDir}`);
    const proc = spawn(cmd, args, { stdio: 'inherit', shell: true, ...options });
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} exited with code ${code}`));
    });
  });
}

function spawnService(name, cmd, args, options = {}) {
  const proc = spawn(cmd, args, { shell: true, ...options });
  
  proc.stdout.on('data', (data) => {
    const lines = data.toString().trim().split('\n');
    lines.forEach(line => {
      if (line) console.log(`[${name}] ${line}`);
    });
  });

  proc.stderr.on('data', (data) => {
    const lines = data.toString().trim().split('\n');
    lines.forEach(line => {
      if (line) console.warn(`[${name} ERROR] ${line}`);
    });
  });

  proc.on('close', (code) => {
    console.log(`[${name}] Exited with code ${code}`);
  });

  return proc;
}

async function main() {
  try {
    // 1. Setup ML virtual environment if not present
    const venvDir = path.join(mlDir, 'venv');
    if (!fs.existsSync(venvDir)) {
      console.log('--- Setting up Python virtual environment (venv) ---');
      await runCommand('python', ['-m', 'venv', 'venv'], { cwd: mlDir });
    }

    // Install Python requirements
    console.log('--- Installing Python ML requirements ---');
    const pipPath = path.join(venvDir, 'Scripts', 'pip.exe');
    await runCommand(pipPath, ['install', '-r', 'requirements.txt'], { cwd: mlDir });

    // 2. Setup Server node_modules if not present
    const serverModules = path.join(serverDir, 'node_modules');
    if (!fs.existsSync(serverModules)) {
      console.log('--- Installing Backend Node dependencies ---');
      await runCommand('npm', ['install'], { cwd: serverDir });
    }

    // 3. Setup Client node_modules if not present
    const clientModules = path.join(clientDir, 'node_modules');
    if (!fs.existsSync(clientModules)) {
      console.log('--- Installing Frontend Node dependencies ---');
      await runCommand('npm', ['install'], { cwd: clientDir });
    }

    console.log('\n=============================================');
    console.log('All dependencies checked. Starting services...');
    console.log('=============================================\n');

    // 4. Start ML Service (Python app.py via start_ml.js or directly Python)
    const pythonPath = path.join(venvDir, 'Scripts', 'python.exe');
    const appPath = path.join(mlDir, 'app.py');
    const mlProc = spawnService('ML-Service', pythonPath, ['-u', appPath], {
      cwd: mlDir,
      env: { ...process.env, USE_MOCK_MODEL: '1', CUDA_VISIBLE_DEVICES: '' }
    });

    // 5. Start Backend Express Server
    const serverProc = spawnService('Express-Server', 'npm', ['run', 'dev'], { cwd: serverDir });

    // 6. Start Frontend Vite Client
    const clientProc = spawnService('Vite-Client', 'npm', ['run', 'dev'], { cwd: clientDir });

    // Handle process exits
    process.on('SIGINT', () => {
      console.log('Shutting down all processes...');
      mlProc.kill();
      serverProc.kill();
      clientProc.kill();
      process.exit();
    });

  } catch (err) {
    console.error('Setup failed:', err);
    process.exit(1);
  }
}

main();
