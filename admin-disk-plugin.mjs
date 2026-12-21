import fs from 'node:fs';
import path from 'node:path';

export function adminDiskSavePlugin() {
  return {
    name: 'admin-disk-save',
    configureServer(server) {
      server.middlewares.use('/__admin/save-config', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
          return;
        }
        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });
        req.on('end', () => {
          try {
            const parsed = JSON.parse(body);
            if (!parsed || typeof parsed !== 'object') {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: 'Invalid JSON payload' }));
              return;
            }
            const target = path.resolve(process.cwd(), 'src/data/gameConfig.json');
            fs.writeFileSync(target, JSON.stringify(parsed, null, 2) + '\n', 'utf-8');
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true, path: 'src/data/gameConfig.json' }));
          } catch (err) {
            res.statusCode = 500;
            res.end(JSON.stringify({ ok: false, error: err instanceof Error ? err.message : 'Write failed' }));
          }
        });
      });

      server.middlewares.use('/__admin/save-layer', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
          return;
        }
        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });
        req.on('end', () => {
          try {
            const parsed = JSON.parse(body);
            const rawName = String(parsed?.filename ?? '').trim();
            const dataUrl = String(parsed?.dataUrl ?? '');
            if (!/^[a-zA-Z0-9_-]+\.png$/.test(rawName)) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: 'Invalid filename (use letters, numbers, _ or - ending with .png)' }));
              return;
            }
            const prefix = 'data:image/png;base64,';
            if (!dataUrl.startsWith(prefix)) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: 'Invalid PNG dataUrl' }));
              return;
            }
            const buf = Buffer.from(dataUrl.slice(prefix.length), 'base64');
            const outDir = path.resolve(process.cwd(), 'public/assets/layers');
            fs.mkdirSync(outDir, { recursive: true });
            const target = path.join(outDir, rawName);
            fs.writeFileSync(target, buf);
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true, path: `public/assets/layers/${rawName}`, bytes: buf.length }));
          } catch (err) {
            res.statusCode = 500;
            res.end(JSON.stringify({ ok: false, error: err instanceof Error ? err.message : 'Write failed' }));
          }
        });
      });
    },
  };
}
