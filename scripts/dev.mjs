// Runs the sync server on 0.0.0.0:8787 (serving built PWA and API) and Vite dev server on 0.0.0.0:5173,
// with a port 3000 reverse proxy for platforms defaulting to port 3000.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import net from 'node:net';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../app/dist');

// Reverse proxy from 0.0.0.0:3000 to 127.0.0.1:5173
const proxy = http.createServer((req, res) => {
  const proxyReq = http.request(
    {
      hostname: '127.0.0.1',
      port: 5173,
      path: req.url,
      method: req.method,
      headers: { ...req.headers, host: '127.0.0.1:5173' },
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 200, proxyRes.headers);
      proxyRes.pipe(res, { end: true });
    }
  );
  proxyReq.on('error', () => {
    res.writeHead(502);
    res.end('Gateway starting...');
  });
  req.pipe(proxyReq, { end: true });
});

// Forward WebSocket upgrades (Vite HMR) so live reload works through the :3000 preview.
// A plain http.createServer proxy drops the `upgrade` event, which silently kills HMR.
proxy.on('upgrade', (req, clientSocket, head) => {
  const upstream = net.connect(5173, '127.0.0.1', () => {
    const headerLines = [
      `${req.method} ${req.url} HTTP/1.1`,
      ...Object.entries(req.headers).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`),
      '',
      '',
    ].join('\r\n');
    upstream.write(headerLines);
    if (head && head.length) upstream.write(head);
    upstream.pipe(clientSocket);
    clientSocket.pipe(upstream);
  });
  const teardown = () => {
    upstream.destroy();
    clientSocket.destroy();
  };
  upstream.on('error', teardown);
  clientSocket.on('error', teardown);
});

proxy.listen(3000, '0.0.0.0', () => {
  console.log('Port 3000 proxy listening on http://0.0.0.0:3000 -> :5173');
});

const procs = [
  spawn('node', ['--watch', 'server/index.mjs'], {
    stdio: 'inherit',
    env: {
      ...process.env,
      PORT: '8787',
      DH_HOST: '0.0.0.0',
      DH_AUTO_APPROVE: '1',
      DH_STATIC_DIR: distDir,
      DH_CUSTODIAN_TOKEN: process.env.DH_CUSTODIAN_TOKEN ?? 'dev-custodian',
    },
  }),
  spawn('npm', ['--prefix', 'app', 'run', 'dev'], { stdio: 'inherit' }),
];
const stop = () => {
  proxy.close();
  procs.forEach((p) => p.kill('SIGTERM'));
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
procs.forEach((p) => p.on('exit', (code) => { if (code) { stop(); process.exit(code); } }));
