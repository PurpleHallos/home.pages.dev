const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function decodeEntities(str) {
    return (str || '').replace(/&(amp|lt|gt|quot|apos|#\d+);/g, (m, e) => {
        if (e[0] === '#') return String.fromCharCode(parseInt(e.slice(1), 10));
        return ENTITIES[e];
    });
}

function tag(block, name) {
    const m = block.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
    return m ? decodeEntities(m[1].trim()) : null;
}

function parseItem(block) {
    const filmTitle = tag(block, 'letterboxd:filmTitle');
    const filmYear = tag(block, 'letterboxd:filmYear');
    const watchedDate = tag(block, 'letterboxd:watchedDate');
    const rewatch = tag(block, 'letterboxd:rewatch') === 'Yes';
    const ratingRaw = tag(block, 'letterboxd:memberRating');
    const link = tag(block, 'link');

    const descMatch = block.match(/<description>[\s\S]*?<!\[CDATA\[([\s\S]*?)\]\]>[\s\S]*?<\/description>/);
    const desc = descMatch ? descMatch[1] : '';

    const posterMatch = desc.match(/<img src="([^"]+)"/);
    const posterUrl = posterMatch ? posterMatch[1] : null;

    const paragraphs = [...desc.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(m => m[1].trim());
    const reviewText = paragraphs
        .filter(p => !/<img/.test(p) && !/^Watched on /.test(p))
        .map(decodeEntities)[0] || null;

    const rating = ratingRaw ? parseFloat(ratingRaw) : null;

    return {
        title: filmTitle,
        year: filmYear ? parseInt(filmYear, 10) : null,
        watchedDate,
        rewatch,
        rating,
        posterUrl,
        link,
        review: reviewText
    };
}

export async function onRequestGet({ env }) {
    const username = env.LETTERBOXD_USERNAME;

    if (!username) {
        return json({ available: false });
    }

    const profileUrl = `https://letterboxd.com/${username}/`;

    try {
        const xml = await fetch(`https://letterboxd.com/${username}/rss/`, {
            headers: { 'User-Agent': 'Mozilla/5.0' }
        }).then(r => r.text());

        const firstItem = xml.match(/<item>([\s\S]*?)<\/item>/);
        if (!firstItem) {
            return json({ available: true, hasEntry: false, profileUrl });
        }

        const entry = parseItem(firstItem[1]);

        return json({
            available: true,
            hasEntry: true,
            profileUrl,
            ...entry
        });
    } catch (e) {
        return json({ available: false });
    }
}

function json(obj) {
    return new Response(JSON.stringify(obj), {
        headers: {
            'content-type': 'application/json',
            'cache-control': 'public, max-age=300'
        }
    });
}
