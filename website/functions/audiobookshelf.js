const STALE_SESSION_MS = 2 * 60 * 1000;
const FALLBACK_RECENT_MS = 3 * 60 * 1000;

async function isActivelyListening(base, token, userId, libraryItemId) {
    try {
        const open = await fetch(`${base}/api/sessions/open`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(r => r.json());
        const session = (open.sessions || []).find(s => s.userId === userId && s.libraryItemId === libraryItemId);
        if (!session) return false;
        return Date.now() - session.updatedAt < STALE_SESSION_MS;
    } catch (e) {
        return null;
    }
}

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

        const activelyListening = await isActivelyListening(base, token, me.id, progress.libraryItemId);
        const recent = activelyListening === null
            ? Date.now() - progress.lastUpdate < FALLBACK_RECENT_MS
            : activelyListening;

        return json({
            listening: true,
            recent,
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
