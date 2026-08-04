const STEAM_ID = '76561199667756486';
const PROFILE_URL = 'https://steamcommunity.com/id/realpurplehallos/';

const STATE_LABEL = {
    0: 'offline',
    1: 'online',
    2: 'busy',
    3: 'away',
    4: 'snooze',
    5: 'looking to trade',
    6: 'looking to play'
};

async function fetchProfileBackground() {
    try {
        const html = await fetch(PROFILE_URL, {
            headers: { 'User-Agent': 'Mozilla/5.0' }
        }).then(r => r.text());

        const videoMatch = html.match(/<video[^>]*poster="([^"]+)"[\s\S]*?<source src="([^"]+\.webm)"/);
        if (videoMatch) {
            return { poster: videoMatch[1], video: videoMatch[2] };
        }

        const imageMatch = html.match(/profile_background_image_content[^>]*background-image:\s*url\(\s*'?"?([^'")]+)/);
        if (imageMatch) {
            return { poster: imageMatch[1], video: null };
        }
    } catch (e) {
        /* no custom background available */
    }
    return null;
}

async function fetchGameDetails(key, appid) {
    try {
        const res = await fetch(
            `https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=${key}&steamid=${STEAM_ID}&include_appinfo=1&include_played_free_games=1&appids_filter[0]=${appid}`
        ).then(r => r.json());
        const game = res.response && res.response.games && res.response.games[0];
        if (!game) return null;
        return {
            playtimeMinutes: game.playtime_forever,
            iconUrl: game.img_icon_url
                ? `https://media.steampowered.com/steamcommunity/public/images/apps/${appid}/${game.img_icon_url}.jpg`
                : null
        };
    } catch (e) {
        return null;
    }
}

export async function onRequestGet({ env }) {
    const key = env.STEAM_API_KEY;

    if (!key) {
        return json({ available: false });
    }

    try {
        const [res, background] = await Promise.all([
            fetch(`https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key=${key}&steamids=${STEAM_ID}`).then(r => r.json()),
            fetchProfileBackground()
        ]);

        const player = res.response && res.response.players && res.response.players[0];
        if (!player) {
            return json({ available: false });
        }

        const inGame = !!player.gameextrainfo;
        let gameDetails = null;
        if (inGame && player.gameid) {
            gameDetails = await fetchGameDetails(key, player.gameid);
        }

        return json({
            available: true,
            name: player.personaname,
            avatar: player.avatarfull,
            profileUrl: player.profileurl,
            state: STATE_LABEL[player.personastate] || 'offline',
            online: player.personastate !== 0,
            inGame,
            game: player.gameextrainfo || null,
            gameIconUrl: gameDetails && gameDetails.iconUrl,
            gameHeroUrl: inGame && player.gameid ? `https://cdn.akamai.steamstatic.com/steam/apps/${player.gameid}/library_hero.jpg` : null,
            playtimeMinutes: gameDetails && gameDetails.playtimeMinutes,
            backgroundVideo: background && background.video,
            backgroundPoster: background && background.poster
        });
    } catch (e) {
        return json({ available: false });
    }
}

function json(obj) {
    return new Response(JSON.stringify(obj), {
        headers: {
            'content-type': 'application/json',
            'cache-control': 'public, max-age=60'
        }
    });
}
