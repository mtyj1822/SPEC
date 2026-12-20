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
    },
  };
}
