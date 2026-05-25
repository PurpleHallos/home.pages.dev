import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { fetchGoodreadsActivities, getFallbackData } = require('./lib/goodreads.cjs');

export async function onRequestGet() {
    try {
        const finalData = await fetchGoodreadsActivities(fetch);

        return new Response(JSON.stringify(finalData), {
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0'
            }
        });
    } catch (error) {
        console.error('Goodreads Error:', error);
        return new Response(JSON.stringify(getFallbackData()), {
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0'
            }
        });
    }
}
