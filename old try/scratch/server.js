const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3005;

const mimeTypes = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
};

http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const pathname = url.pathname;
    let filePath = '.' + pathname;
    if (filePath === './') filePath = './index.html';

    if (pathname === '/fetchgoodreads') {
        try {
            const userId = '187863776';
            const ts = Date.now();
            const updatesUrl = `https://www.goodreads.com/user/updates_rss/${userId}-hallos-purple?t=${ts}`;
            const shelfUrl = `https://www.goodreads.com/review/list_rss/${userId}?shelf=currently-reading&t=${ts}`;
            
            const [updatesRes, shelfRes] = await Promise.all([
                fetch(updatesUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } }),
                fetch(shelfUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } })
            ]);

            const updatesXml = await updatesRes.text();
            const shelfXml = await shelfRes.text();

            const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/\s+/g, ' ').trim();
            const normalize = (title) => {
                let t = title.trim().replace(/^'|'$/g, '').toLowerCase();
                return t.split(':')[0].split('(')[0].trim();
            };

            const results = [];
            const seen = new Set();
            const finished = new Set();

            // 1. Updates
            const updateItems = updatesXml.match(/<item>([\s\S]*?)<\/item>/g) || [];
            for (const item of updateItems) {
                const titleMatch = item.match(/<title>([\s\S]*?)<\/title>/i);
                let text = decode((titleMatch ? titleMatch[1] : '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1'));

                if (text.match(/(?:finished reading|has read) (.+)/i)) {
                    finished.add(normalize(text.match(/(?:finished reading|has read) (.+)/i)[1]));
                    continue;
                }

                const pMatch = text.match(/(\d+)%\s+done\s+with\s+(.+)/i) || text.match(/on page (\d+) of (\d+) of (.+)/i) || text.match(/(?:started reading|is currently reading) (.+)/i);
                if (pMatch) {
                    let book, p;
                    if (pMatch[3]) { p = Math.round((parseInt(pMatch[1]) / parseInt(pMatch[2])) * 100); book = pMatch[3]; }
                    else if (pMatch[2]) { p = parseInt(pMatch[1]); book = pMatch[2]; }
                    else { p = 1; book = pMatch[1]; }

                    const norm = normalize(book);
                    if (!seen.has(norm) && !finished.has(norm)) {
                        results.push({
                            title: book.trim().replace(/^'|'$/g, ''),
                            percent: p,
                            link: (item.match(/<link>([\s\S]*?)<\/link>/)?.[1] || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1').trim(),
                            time: 'حديث',
                            status: ''
                        });
                        seen.add(norm);
                    }
                }
                if (results.length >= 4) break;
            }

            // 2. Shelf backup
            if (results.length < 4) {
                const shelfItems = shelfXml.match(/<item>([\s\S]*?)<\/item>/g) || [];
                for (const item of shelfItems) {
                    const titleMatch = item.match(/<title>([\s\S]*?)<\/title>/i);
                    let title = decode((titleMatch ? titleMatch[1] : '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1'));
                    const norm = normalize(title);
                    if (!seen.has(norm) && !finished.has(norm)) {
                        results.push({
                            title: title.replace(/^'|'$/g, ''),
                            percent: 1,
                            link: (item.match(/<link>([\s\S]*?)<\/link>/)?.[1] || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1').trim(),
                            time: 'حديث',
                            status: ''
                        });
                        seen.add(norm);
                    }
                    if (results.length >= 4) break;
                }
            }

            res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
            return res.end(JSON.stringify(results));
        } catch (e) {
            console.error(e);
            res.writeHead(500); return res.end('Error');
        }
    }

    if (pathname === '/fetchblog') {
        const data = [{ title: 'مرحباً بك في PurpleYard', description: 'مدونتي الشخصية', link: 'https://purpleyard.xyz', date: '2026-04-25' }];
        res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        return res.end(JSON.stringify(data));
    }

    if (pathname === '/fetchyoutube') {
        const data = { title: 'أكره التطبيقات الدينية', description: 'فيديو جديد', thumbnail: 'https://img.youtube.com/vi/zax21mnqJLw/maxresdefault.jpg', videoUrl: '#', publishedAt: 'Mar 26, 2026' };
        res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        return res.end(JSON.stringify(data));
    }

    const extname = path.extname(filePath);
    const contentType = mimeTypes[extname] || 'application/octet-stream';

    fs.readFile(filePath, (error, content) => {
        if (error) {
            res.writeHead(error.code == 'ENOENT' ? 404 : 500);
            res.end(error.code == 'ENOENT' ? '404' : '500');
        } else {
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content, 'utf-8');
        }
    });
}).listen(PORT, () => console.log(`Server running at http://localhost:${PORT}/`));
