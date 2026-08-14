const http = require('http');
const fs = require('fs');
const path = require('path');

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (err, origin) => {
    console.error('Uncaught Exception:', err, 'origin:', origin);
});

const { fetchGoodreadsActivities, getFallbackData } = require('./functions/lib/goodreads.cjs');
const { fetchAnilistActivities, getFallbackData: getAnilistFallback } = require('./functions/lib/anilist.cjs');

const PORT = 3057;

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

function decodeHtmlEntities(text) {
    return text
        .replace(/&#x([0-9a-fA-F]+);/gi, (_, hex) => {
            const code = parseInt(hex, 16);
            return code === 10 || code === 13 ? ' ' : String.fromCodePoint(code);
        })
        .replace(/&#(\d+);/g, (_, num) => {
            const code = parseInt(num, 10);
            return code === 10 || code === 13 ? ' ' : String.fromCodePoint(code);
        })
        .replace(/&nbsp;/gi, ' ')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;|&apos;/gi, "'")
        .replace(/&amp;/gi, '&');
}

function plainTextFromHtml(html) {
    let text = html;
    for (let i = 0; i < 2; i++) {
        text = decodeHtmlEntities(text);
    }
    return text
        .replace(/<[^>]*>/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

async function fetchBlogData() {
    try {
        console.log('Fetching Blog RSS feed...');
        const response = await fetch('https://purpleyard.xyz/index.xml', {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            }
        });
        if (!response.ok) throw new Error(`Blog RSS failed: ${response.status}`);
        const xmlText = await response.text();
        
        const articles = [];
        const itemRegex = /<item>([\s\S]*?)<\/item>/g;
        let match;
        let count = 0;
        
        while ((match = itemRegex.exec(xmlText)) !== null && count < 6) {
            const itemContent = match[1];
            
            const titleMatch = itemContent.match(/<title><!\[CDATA\[(.*?)\]\]><\/title>|<title>(.*?)<\/title>/);
            const title = titleMatch ? (titleMatch[1] || titleMatch[2] || '').trim() : '';
            
            const linkMatch = itemContent.match(/<link>(.*?)<\/link>/);
            const link = linkMatch ? linkMatch[1].trim() : '';
            
            const descMatch = itemContent.match(/<description><!\[CDATA\[(.*?)\]\]><\/description>|<description>(.*?)<\/description>/);
            const description = descMatch ? (descMatch[1] || descMatch[2] || '').trim() : '';
            
            const dateMatch = itemContent.match(/<pubDate>(.*?)<\/pubDate>/);
            const pubDate = dateMatch ? dateMatch[1].trim() : '';
            
            let date = 'Recent';
            if (pubDate) {
                try {
                    const articleDate = new Date(pubDate);
                    date = articleDate.toLocaleDateString('en-US', { 
                        year: 'numeric', 
                        month: 'short', 
                        day: 'numeric' 
                    });
                } catch (e) {}
            }
            
            const cleanTitle = plainTextFromHtml(title);
            const cleanDescription = plainTextFromHtml(description).substring(0, 100);
            
            if (cleanTitle && link) {
                articles.push({
                    title: cleanTitle,
                    link: link,
                    description: cleanDescription + (cleanDescription.length >= 100 ? '...' : ''),
                    date: date
                });
                count++;
            }
        }
        return articles;
    } catch (e) {
        console.error('Blog Fetch Error:', e);
        return [
            {
                title: "Welcome to PurpleYard",
                link: "https://purpleyard.xyz",
                description: "My personal blog where I share thoughts, tutorials, and experiences...",
                date: "Recent"
            }
        ];
    }
}

async function fetchAnilistData() {
    try {
        console.log('Fetching AniList activities...');
        return await fetchAnilistActivities(fetch);
    } catch (error) {
        console.error('AniList Fetch Error:', error);
        return getAnilistFallback();
    }
}

async function fetchGoodreadsData() {
    try {
        console.log('Fetching Goodreads RSS feeds...');
        return await fetchGoodreadsActivities(fetch);
    } catch (error) {
        console.error('Goodreads Fetch Error:', error);
        return getFallbackData();
    }
}

const server = http.createServer(async (req, res) => {
    if (req.url.startsWith('/fetchyoutube')) {
        const data = await fetchYoutubeData();
        res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify(data));
        return;
    }

    if (req.url.startsWith('/fetchblog')) {
        const data = await fetchBlogData();
        res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify(data));
        return;
    }

    if (req.url.startsWith('/fetchanilist')) {
        const data = await fetchAnilistData();
        res.writeHead(200, {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0'
        });
        res.end(JSON.stringify(data));
        return;
    }

    if (req.url.startsWith('/fetchgoodreads')) {
        const data = await fetchGoodreadsData();
        res.writeHead(200, {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0'
        });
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
