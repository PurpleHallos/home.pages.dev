import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.dirname(url.fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 8791;

// Load .dev.vars into process.env, same convention as `wrangler pages dev`.
const devVarsPath = path.join(ROOT, '.dev.vars');
if (fs.existsSync(devVarsPath)) {
    for (const line of fs.readFileSync(devVarsPath, 'utf8').split('\n')) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eq = trimmed.indexOf('=');
        if (eq === -1) continue;
        const key = trimmed.slice(0, eq).trim();
        let value = trimmed.slice(eq + 1).trim();
        if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
            value = value.slice(1, -1);
        }
        if (!(key in process.env)) process.env[key] = value;
    }
}

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css',
    '.js': 'application/javascript',
    '.json': 'application/json',
    '.webp': 'image/webp',
    '.avif': 'image/avif',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webm': 'video/webm',
    '.txt': 'text/plain',
    '.ico': 'image/x-icon'
};

const server = http.createServer(async (req, res) => {
    try {
        const parsed = new URL(req.url, `http://${req.headers.host}`);
        let pathname = decodeURIComponent(parsed.pathname);

        // Route to a Pages Function if one matches, e.g. /audiobookshelf -> functions/audiobookshelf.js
        const fnCandidate = path.join(ROOT, 'functions', pathname.replace(/^\/+/, '') + '.js');
        if (fs.existsSync(fnCandidate)) {
            const mod = await import(url.pathToFileURL(fnCandidate).href + `?t=${Date.now()}`);
            const handlerName = `onRequest${req.method[0]}${req.method.slice(1).toLowerCase()}`;
            const handler = mod[handlerName] || mod.onRequest;
            if (!handler) {
                res.writeHead(405).end('Method not allowed');
                return;
            }
            const request = new Request(parsed.href, { method: req.method, headers: req.headers });
            const response = await handler({ request, env: process.env, params: {} });
            res.writeHead(response.status, Object.fromEntries(response.headers));
            res.end(Buffer.from(await response.arrayBuffer()));
            return;
        }

        // Static file serving
        if (pathname === '/') pathname = '/index.html';
        const filePath = path.join(ROOT, pathname);
        if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
            res.writeHead(404).end('Not found');
            return;
        }
        const ext = path.extname(filePath);
        res.writeHead(200, { 'content-type': MIME[ext] || 'application/octet-stream' });
        fs.createReadStream(filePath).pipe(res);
    } catch (e) {
        console.error(e);
        res.writeHead(500).end('Internal error');
    }
});

server.listen(PORT, () => console.log(`Dev server (with Pages Functions) running at http://localhost:${PORT}`));
