const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const logFile = fs.createWriteStream(path.join(__dirname, 'ml_service.log'), { flags: 'a' });

console.log('Spawning ML service python process...');
logFile.write(`--- Starting ML Service at ${new Date().toISOString()} ---\n`);

const wsPath = 'c:\\Users\\rajak\\OneDrive\\Desktop\\HONEYWELL HACTHON';
const pyPath = path.join(wsPath, 'ml-service', 'venv', 'Scripts', 'python.exe');
const appPath = path.join(wsPath, 'ml-service', 'app.py');

const pyProcess = spawn(pyPath, ['-u', appPath], {
  cwd: path.join(wsPath, 'ml-service'),
  env: { ...process.env, USE_MOCK_MODEL: '1', CUDA_VISIBLE_DEVICES: '' },
  shell: false
});

pyProcess.stdout.on('data', (data) => {
  const str = data.toString();
  process.stdout.write(str);
  logFile.write(str);
});

pyProcess.stderr.on('data', (data) => {
  const str = data.toString();
  process.stderr.write(str);
  logFile.write('[STDERR] ' + str);
});

pyProcess.on('close', (code) => {
  console.log(`ML service process exited with code ${code}`);
  logFile.write(`--- Process exited with code ${code} at ${new Date().toISOString()} ---\n`);
});

// Keep node process alive
setInterval(() => {}, 1000);
