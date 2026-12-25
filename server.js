// Local and Docker server. Vercel does not use this file.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import copilot from './api/copilot.js';
import health from './api/health.js';
const files = { '/': 'index.html', '/addons.js': 'addons.js', '/lab.js': 'lab.js' };
createServer(async (req, res) => {
  res.status = c => { res.statusCode = c; return res; };
  res.json = o => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(o)); };
  const path = req.url.split('?')[0];
  if (path === '/api/health') return health(req, res);
  if (path === '/api/copilot') {
    let body = '';
    for await (const c of req) { body += c; if (body.length > 4000) return res.status(413).json({ error: 'Too large' }); }
    try { req.body = JSON.parse(body || '{}'); } catch { return res.status(400).json({ error: 'Bad JSON' }); }
    req.headers['x-forwarded-for'] = req.socket.remoteAddress;
    return copilot(req, res);
  }
  if (!Object.hasOwn(files, path)) return res.status(404).json({ error: 'Not found' });
  res.setHeader('content-type', path === '/' ? 'text/html; charset=utf-8' : 'text/javascript');
  res.end(await readFile(new URL('./public/' + files[path], import.meta.url)));
}).listen(process.env.PORT || 3000);
