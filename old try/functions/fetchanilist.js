import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { fetchAnilistActivities, getFallbackData } = require('./lib/anilist.cjs');

export async function onRequestGet() {
    try {
        const data = await fetchAnilistActivities(fetch);
        return new Response(JSON.stringify(data), {
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0'
            }
        });
    } catch (error) {
        console.error('AniList Error:', error);
        return new Response(JSON.stringify(getFallbackData()), {
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0'
            }
        });
    }
}
