const STEAM_PROFILE = 'https://steamcommunity.com/id/realpurplehallos/';
const DEFAULT_GAME = {
    gameName: 'Gore Screaming Show',
    gameImage: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2182690/header.jpg?t=1730123968',
    profileUrl: 'https://store.steampowered.com/app/2182690/Gore_Screaming_Show/',
    playTime: 'Currently In-Game',
    lastPlayed: 'Playing right now'
};

export async function onRequestGet({ request, waitUntil }) {
    let res = await caches.default.match(request.url);

    if (res) {
        res = await res.json();
        waitUntil(updateCache(request.url));
    } else {
        res = await fetchData();
        waitUntil(updateCache(request.url, res));
    }

    return new Response(JSON.stringify(res), {
        headers: {
            'content-type': 'application/json',
            'cache-control': 'no-cache, no-store, must-revalidate, max-age=0'
        }
    });
}

function stripHtml(text) {
    return text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function headerImage(appId) {
    return `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`;
}

function storeUrl(appId, slug = '') {
    return slug
        ? `https://store.steampowered.com/app/${appId}/${slug}/`
        : `https://store.steampowered.com/app/${appId}/`;
}

async function fetchData() {
    try {
        const response = await fetch(STEAM_PROFILE, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                'Accept-Language': 'en-US,en;q=0.9'
            }
        });

        if (!response.ok) throw new Error(`Steam profile request failed: ${response.status}`);

        const html = await response.text();
        const inGameBlock = html.match(/<div class="profile_in_game[\s\S]*?<\/div>\s*<\/div>/i)?.[0] || '';
        const nameMatch = inGameBlock.match(/<div class="profile_in_game_name">([\s\S]*?)<\/div>/i)
            || html.match(/<div class="profile_in_game_name">([\s\S]*?)<\/div>/i);

        if (nameMatch) {
            const gameName = stripHtml(nameMatch[1]);
            const appIdMatch = inGameBlock.match(/\/app\/(\d+)/i)
                || inGameBlock.match(/data-appid="(\d+)"/i);

            if (gameName && appIdMatch) {
                const appId = appIdMatch[1];
                return {
                    gameName,
                    gameImage: headerImage(appId),
                    playTime: 'Currently In-Game',
                    lastPlayed: 'Playing right now',
                    profileUrl: storeUrl(appId)
                };
            }

            if (gameName) {
                return { ...DEFAULT_GAME, gameName, profileUrl: STEAM_PROFILE };
            }
        }

        const recentMatch = html.match(/<div class="recent_game">([\s\S]*?)<\/div>\s*<\/div>/i);
        if (recentMatch) {
            const block = recentMatch[1];
            const recentName = stripHtml(block.match(/<div class="game_name">([\s\S]*?)<\/div>/i)?.[1] || '');
            const appId = block.match(/\/app\/(\d+)/i)?.[1];

            if (recentName && appId) {
                return {
                    gameName: recentName,
                    gameImage: headerImage(appId),
                    playTime: stripHtml(block.match(/<div class="playtime">([\s\S]*?)<\/div>/i)?.[1] || 'Recently Played'),
                    lastPlayed: 'Recently Played',
                    profileUrl: storeUrl(appId)
                };
            }
        }

        return { ...DEFAULT_GAME, profileUrl: STEAM_PROFILE };
    } catch (error) {
        console.error('Error fetching Steam data:', error);
        return { ...DEFAULT_GAME, profileUrl: STEAM_PROFILE };
    }
}

async function updateCache(url, data = null) {
    if (!data) data = await fetchData();
    await caches.default.put(url, new Response(JSON.stringify(data), {
        headers: {
            'content-type': 'application/json',
            'cache-control': 'public, max-age=300'
        }
    }));
}
