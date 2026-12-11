// Genera las fotos de la galería y los cuadros del giro 360° a partir de un modelo 3D (.glb).
// Abre el modelo con three.js (viewer.html) en Edge sin ventana, mueve la cámara y toma capturas.
//
// Uso (desde la raíz del proyecto):
//   node tools/render-360/render.mjs <modelo.glb> <carpeta-salida> <vistas>
//   vistas = "nombre:theta:phi" separadas por comas. theta = giro alrededor (grados), phi = altura
//   (0 = desde arriba, 90 = de lado). Ej: "giro-01:180:75,giro-02:170:75"
//   DPR=0.8 -> 800x800 px (cuadros 360°) · DPR=1.4 -> 1400x1400 px (tomas de la galería, para el zoom)
//
// Ejemplo completo: ver docs/modelos/README.md
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const [modelPath, outDir, list] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const server = http.createServer((req, res) => {
  const file = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]));
  // viewer.html vive junto a este script; el modelo, relativo a la carpeta actual
  if (!fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': file.endsWith('.glb') ? 'model/gltf-binary' : 'text/html' });
  fs.createReadStream(file).pipe(res);
}).listen(0);
const httpPort = server.address().port;
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const port = 9300 + Math.floor(Math.random() * 500);
const edge = spawn(EDGE, ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${process.env.TEMP}/edge-r-${port}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let target; for (let i = 0; i < 50 && !target; i++) { await sleep(200); try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'); } catch {} }
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r, { once: true }));
let id = 0; const pending = new Map();
ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async expr => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
await send('Emulation.setDeviceMetricsOverride', { width: 1000, height: 1000, deviceScaleFactor: Number(process.env.DPR || 1), mobile: false });
await send('Page.navigate', { url: `http://127.0.0.1:${httpPort}/tools/render-360/viewer.html?model=/${modelPath.split(path.sep).join('/')}` });
for (let i = 0; i < 120; i++) { await sleep(500); if (await evaluate("document.body.dataset.ready === '1'")) break; }
await sleep(800);
for (const item of list.split(',')) {
  const [name, theta, phi, radius = '105%'] = item.split(':');
    await evaluate(`setView(${theta}, ${phi}, ${radius === '105%' ? 1.12 : radius})`);
  const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
  fs.writeFileSync(path.join(outDir, name + '.jpg'), Buffer.from(shot.result.data, 'base64'));
}
console.log('ok', list.split(',').length, 'capturas');
ws.close(); edge.kill(); server.close(); process.exit();
