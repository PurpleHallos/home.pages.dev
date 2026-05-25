const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;

const MIME_TYPES = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.avif': 'image/avif',
    '.woff2': 'font/woff2',
};

async function fetchYoutubeData() {
    try {
        const channelId = 'UCg2t_zRgiKpVerhYTXQj3GQ';
        console.log('Fetching YouTube RSS feed...');
        const response = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            }
        });
        if (!response.ok) throw new Error(`RSS failed: ${response.status}`);
        const rssText = await response.text();
        const entryMatch = rssText.match(/<entry>([\s\S]*?)<\/entry>/);
        if (!entryMatch) throw new Error('No entry');
        const entryContent = entryMatch[1];
        
        const videoIdMatch = entryContent.match(/<yt:videoId>(.*?)<\/yt:videoId>/);
        const videoId = videoIdMatch ? videoIdMatch[1].trim() : '';
        const titleMatch = entryContent.match(/<title>(.*?)<\/title>/);
        const title = titleMatch ? titleMatch[1].trim() : 'Latest Video';
        const linkMatch = entryContent.match(/<link[^>]*href="([^"]*)"/);
        const videoUrl = linkMatch ? linkMatch[1].trim() : `https://www.youtube.com/watch?v=${videoId}`;
        const thumbnail = videoId
            ? `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`
            : '';
        const publishedMatch = entryContent.match(/<published>(.*?)<\/published>/);
        let publishedAt = 'Recent';
        if (publishedMatch) {
            try {
                const date = new Date(publishedMatch[1].trim());
                publishedAt = date.toLocaleDateString('en-US', { 
                    year: 'numeric', 
                    month: 'short', 
                    day: 'numeric' 
                });
            } catch (e) {}
        }
        return {
            title,
            description: 'Latest video from Hallos | هالوس',
            thumbnail,
            videoUrl,
            publishedAt
        };
    } catch (e) {
        console.error('YouTube Fetch Error:', e);
        return {
            title: "أكره التطبيقات الدينية",
            description: "Check out my latest content on YouTube!",
            thumbnail: "https://img.youtube.com/vi/zax21mnqJLw/maxresdefault.jpg",
            videoUrl: "https://www.youtube.com/watch?v=zax21mnqJLw",
            publishedAt: "Mar 26, 2026"
        };
    }
}

const server = http.createServer(async (req, res) => {
    if (req.url === '/fetchyoutube') {
        const data = await fetchYoutubeData();
        res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify(data));
        return;
    }

    if (req.url.startsWith('/fetch')) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify([]));
        return;
    }

    let filePath = path.join(__dirname, req.url === '/' ? 'index.html' : req.url.split('?')[0]);
    const extname = path.extname(filePath);
    let contentType = MIME_TYPES[extname] || 'application/octet-stream';

    fs.readFile(filePath, (error, content) => {
        if (error) {
            res.writeHead(error.code === 'ENOENT' ? 404 : 500);
            res.end(error.code === 'ENOENT' ? 'File not found' : `Error: ${error.code}`);
        } else {
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content, 'utf-8');
        }
    });
});

server.listen(PORT, () => {
    console.log(`Server: http://localhost:${PORT}/`);
});
