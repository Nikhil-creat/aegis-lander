// Local and Docker server. Vercel does not use this file.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import copilot from './api/copilot.js';
import report from './api/report.js';
import health from './api/health.js';
const types = { html: 'text/html; charset=utf-8', js: 'text/javascript', json: 'application/json', png: 'image/png', css: 'text/css', svg: 'image/svg+xml' };
createServer(async (req, res) => {
  res.status = c => { res.statusCode = c; return res; };
  res.json = o => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(o)); };
  const path = req.url.split('?')[0];
  if (path === '/api/health') return health(req, res);
  if (path === '/api/copilot' || path === '/api/report') {
    let body = '';
    for await (const c of req) { body += c; if (body.length > 4000) return res.status(413).json({ error: 'Too large' }); }
    try { req.body = JSON.parse(body || '{}'); } catch { return res.status(400).json({ error: 'Bad JSON' }); }
    req.headers['x-forwarded-for'] = req.socket.remoteAddress;
    return (path === '/api/report' ? report : copilot)(req, res);
  }
  const file = path === '/' ? 'index.html' : path.slice(1);
  if (!/^[\w/-]+(\.min)?\.(html|js|json|png|css|svg)$/.test(file)) return res.status(404).json({ error: 'Not found' });
  try {
    const data = await readFile(new URL('./public/' + file, import.meta.url));
    res.setHeader('content-type', types[file.split('.').pop()]);
    res.end(data);
  } catch { res.status(404).json({ error: 'Not found' }); }
}).listen(process.env.PORT || 3000);
