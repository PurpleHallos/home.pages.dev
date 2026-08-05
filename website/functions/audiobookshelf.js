const RECENT_MS = 20 * 60 * 1000;

export async function onRequestGet({ env }) {
    const base = env.ABS_URL || 'https://audiobookshelf.purplehallos.com';
    const token = env.ABS_TOKEN;

    if (!token) {
        return json({ listening: false });
    }

    try {
        const me = await fetch(`${base}/api/me`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(r => r.json());

        const progress = (me.mediaProgress || [])
            .filter(p => !p.isFinished)
            .sort((a, b) => b.lastUpdate - a.lastUpdate)[0];

        if (!progress) {
            return json({ listening: false });
        }

        const item = await fetch(`${base}/api/items/${progress.libraryItemId}`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(r => r.json());

        const meta = item.media.metadata;
        const chapters = (item.media.chapters || []).map(c => ({ start: c.start, end: c.end, title: c.title }));

        return json({
            listening: true,
            recent: Date.now() - progress.lastUpdate < RECENT_MS,
            title: meta.title,
            author: (meta.authors || []).map(a => a.name).join(', ') || (meta.narrators || []).join(', '),
            progress: progress.progress,
            currentTime: progress.currentTime,
            duration: progress.duration,
            lastUpdate: progress.lastUpdate,
            coverUrl: `/audiobookshelf-cover?id=${progress.libraryItemId}`,
            chapters
        });
    } catch (e) {
        return json({ listening: false });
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
