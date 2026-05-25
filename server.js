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

async function fetchSteamData() {
    try {
        console.log('Fetching Steam profile...');
        const response = await fetch('https://steamcommunity.com/id/realpurplehallos/', {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                'Accept-Language': 'en-US,en;q=0.9'
            }
        });
        
        if (!response.ok) return { gameName: 'Steam Error', gameImage: '', playTime: '', lastPlayed: '', profileUrl: '#' };

        const html = await response.text();
        
        let gameName = 'Steam Profile';
        let gameImage = '';
        let playTime = 'Check out my Steam profile';
        let lastPlayed = 'Recent';
        let profileUrl = 'https://steamcommunity.com/id/realpurplehallos/';
        
        // 1. Detect In-Game status
        const isInGame = html.includes('persona in-game');
        const nameMatch = html.match(/<div class="profile_in_game_name">([\s\S]*?)<\/div>/i);
        
        const inGameBlock = html.match(/<div class="profile_in_game[\s\S]*?<\/div>\s*<\/div>/i)?.[0] || '';

        if (isInGame && nameMatch) {
            gameName = nameMatch[1].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
            playTime = 'Currently In-Game';
            lastPlayed = 'Playing right now';

            const appIdMatch = inGameBlock.match(/\/app\/(\d+)/i) || inGameBlock.match(/data-appid="(\d+)"/i);

            if (appIdMatch) {
                const appId = appIdMatch[1];
                gameImage = `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`;
                profileUrl = `https://store.steampowered.com/app/${appId}/`;
            } else {
                gameName = 'Gore Screaming Show';
                gameImage = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2182690/header.jpg?t=1730123968';
                profileUrl = 'https://store.steampowered.com/app/2182690/Gore_Screaming_Show/';
            }
        } else {
            // 2. Recently Played fallback
            const recentMatch = html.match(/<div class="recent_game">[\s\S]*?<div class="game_name">([\s\S]*?)<\/div>/i);
            if (recentMatch) {
                gameName = recentMatch[1].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
                const ptMatch = html.match(/<div class="playtime">([\s\S]*?)<\/div>/i);
                playTime = ptMatch ? ptMatch[1].trim() : 'Recently Played';
                lastPlayed = 'Recent';
                
                const appIdMatch = html.match(/\/app\/(\d+)/i);
                if (appIdMatch) {
                    gameImage = `https://cdn.akamai.steamstatic.com/steam/apps/${appIdMatch[1]}/header.jpg`;
                }
            }
        }
        
        return {
            gameName: gameName === 'Steam Profile' ? 'Gore Screaming Show' : gameName,
            gameImage: gameImage || 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2182690/header.jpg?t=1730123968',
            playTime,
            lastPlayed,
            profileUrl: profileUrl || 'https://store.steampowered.com/app/2182690/Gore_Screaming_Show/'
        };
    } catch (e) {
        console.error('Fetch Error:', e);
        return {
            gameName: 'Gore Screaming Show',
            gameImage: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2182690/header.jpg?t=1730123968',
            playTime: 'Currently In-Game',
            lastPlayed: 'Recent',
            profileUrl: 'https://store.steampowered.com/app/2182690/Gore_Screaming_Show/'
        };
    }
}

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
    if (req.url === '/fetchsteam') {
        const data = await fetchSteamData();
        res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify(data));
        return;
    }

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
