export default {
    async fetch(request, env, ctx) {
        try {
            console.log('Fetching Steam profile data...');
            
            // Fetch the Steam profile page
            const profileResponse = await fetch('https://steamcommunity.com/id/realpurplehallos/', {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                    'Accept-Language': 'en-US,en;q=0.9',
                    'Cache-Control': 'no-cache'
                }
            });
            
            console.log('Steam profile response status:', profileResponse.status);
            
            if (!profileResponse.ok) {
                throw new Error(`Steam profile request failed: ${profileResponse.status}`);
            }
            
            const profileHtml = await profileResponse.text();
            console.log('Steam profile HTML fetched, length:', profileHtml.length);
            
            // Parse the profile HTML to extract game data
            const gameData = parseSteamProfile(profileHtml);
            console.log('Parsed game data:', gameData);
            
            return new Response(JSON.stringify(gameData), {
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                    'Cache-Control': 'public, max-age=300' // Cache for 5 minutes
                }
            });
            
        } catch (error) {
            console.error('Error fetching Steam data:', error);
            console.error('Error stack:', error.stack);
            
            // Return fallback data if fetch fails
            const fallbackData = {
                gameName: "Steam Profile",
                gameImage: "",
                playTime: "Check out my Steam profile",
                lastPlayed: "Recent",
                profileUrl: "https://steamcommunity.com/id/realpurplehallos/"
            };
            
            return new Response(JSON.stringify(fallbackData), {
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                }
            });
        }
    }
};

function stripHtml(text) {
    return text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function parseSteamProfile(html) {
    try {
        console.log('Parsing Steam profile HTML...');
        
        let gameName = 'Steam Profile';
        let gameImage = '';
        let playTime = 'Check out my Steam profile';
        let lastPlayed = 'Recent';
        let profileUrl = 'https://steamcommunity.com/id/realpurplehallos/';
        
        // 1. Check if CURRENTLY IN-GAME (Priority)
        const inGameRegex = /<div class="profile_in_game persona in-game">[\s\S]*?<div class="profile_in_game_name">([\s\S]*?)<\/div>/i;
        const inGameMatch = html.match(inGameRegex);
        
        if (inGameMatch) {
            gameName = stripHtml(inGameMatch[1]);
            playTime = 'Currently In-Game';
            lastPlayed = 'Playing right now';
            
            // Try to find the AppID to get a high-quality header image
            const appIdMatch = html.match(/\/app\/(\d+)/i) || html.match(/appid=(\d+)/i);
            if (appIdMatch) {
                gameImage = `https://cdn.akamai.steamstatic.com/steam/apps/${appIdMatch[1]}/header.jpg`;
            } else {
                // Try to find the logo for the currently playing game
                const logoRegex = /<div class="profile_in_game_logo">[\s\S]*?<img src="([^"]+)"/i;
                const logoMatch = html.match(logoRegex);
                if (logoMatch) {
                    gameImage = logoMatch[1];
                }
            }
            
            console.log('Found active game:', gameName);
        } else {
            // 2. Fallback to RECENTLY PLAYED
            const recentGameRegex = /<div class="recent_game">[\s\S]*?<div class="game_name">([\s\S]*?)<\/div>[\s\S]*?<div class="playtime">([\s\S]*?)<\/div>/i;
            const recentMatch = html.match(recentGameRegex);
            
            if (recentMatch) {
                gameName = stripHtml(recentMatch[1]);
                playTime = recentMatch[2].trim();
                lastPlayed = 'Recently Played';
                
                // Try to find the AppID for recent game image
                const appIdMatch = html.match(/\/app\/(\d+)/i) || html.match(/appid=(\d+)/i);
                if (appIdMatch) {
                    gameImage = `https://cdn.akamai.steamstatic.com/steam/apps/${appIdMatch[1]}/header.jpg`;
                } else {
                    const recentImageRegex = /<div class="recent_game_image">[\s\S]*?<img src="([^"]+)"/i;
                    const recentImageMatch = html.match(recentImageRegex);
                    if (recentImageMatch) {
                        gameImage = recentImageMatch[1];
                    }
                }
                console.log('Found recent game:', gameName);
            }
        }
        
        // If still no game name, use profile title
        if (gameName === 'Steam Profile') {
            const titleMatch = html.match(/<title>Steam Community :: (.*?)<\/title>/i);
            if (titleMatch) {
                gameName = titleMatch[1].trim();
            }
        }
        
        return {
            gameName,
            gameImage,
            playTime,
            lastPlayed,
            profileUrl
        };
        
    } catch (error) {
        console.error('Error parsing Steam profile:', error);
        return {
            gameName: "Steam Profile",
            gameImage: "",
            playTime: "Check out my Steam profile",
            lastPlayed: "Recent",
            profileUrl: "https://steamcommunity.com/id/realpurplehallos/"
        };
    }
}
        
    } catch (error) {
        console.error('Error parsing Steam profile:', error);
        return {
            gameName: "Steam Profile",
            gameImage: "",
            playTime: "Check out my Steam profile",
            lastPlayed: "Recent",
            profileUrl: "https://steamcommunity.com/id/realpurplehallos/"
        };
    }
}

