'use strict';

const GOODREADS_USER_ID = '187863776';
const GOODREADS_PROFILE = `https://www.goodreads.com/user/show/${GOODREADS_USER_ID}`;

function decodeHtml(text) {
    return text
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;|&apos;/g, "'")
        .replace(/\s+/g, ' ')
        .trim();
}

function cleanBookTitle(title) {
    return title.trim().replace(/^['"]|['"]$/g, '').replace(/\s+by\s+.+$/i, '').trim();
}

function normalizeTitle(title) {
    return cleanBookTitle(title).toLowerCase().split(':')[0].split('(')[0].trim();
}

function parseReadingUpdate(titleText) {
    const page = titleText.match(/on page (\d+) of (\d+) of (.+)/i);
    if (page) {
        const total = parseInt(page[2], 10);
        const current = parseInt(page[1], 10);
        return {
            book: page[3],
            percent: total > 0 ? Math.max(1, Math.round((current / total) * 100)) : 1
        };
    }

    const percent = titleText.match(/(\d+)%\s+done\s+with\s+(.+)/i);
    if (percent) {
        return { book: percent[2], percent: parseInt(percent[1], 10) };
    }

    const reading = titleText.match(/(?:started reading|is currently reading)\s+['"]?(.+?)['"]?\s*$/i)
        || titleText.match(/(?:started reading|is currently reading)\s+(.+)/i);
    if (reading) {
        return { book: reading[1], percent: 1 };
    }

    return null;
}

function formatRelativeTime(pubDate, now = Date.now()) {
    if (!pubDate) return 'حديث';
    try {
        const date = new Date(pubDate);
        if (Number.isNaN(date.getTime())) return 'حديث';
        const diffDays = Math.floor((now - date.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays < 0) return 'حديث';
        if (diffDays === 0) return 'اليوم';
        if (diffDays === 1) return 'أمس';
        if (diffDays < 7) return `منذ ${diffDays} أيام`;

        const weeks = Math.floor(diffDays / 7);
        if (diffDays < 30) {
            if (weeks === 1) return 'منذ أسبوع';
            if (weeks === 2) return 'منذ أسبوعين';
            return `منذ ${weeks} أسابيع`;
        }

        const months = Math.floor(diffDays / 30);
        if (diffDays < 365) {
            if (months === 1) return 'منذ شهر';
            if (months === 2) return 'منذ شهرين';
            if (months <= 10) return `منذ ${months} أشهر`;
            return `منذ ${months} شهراً`;
        }

        const years = Math.floor(diffDays / 365);
        if (years === 1) return 'منذ سنة';
        if (years === 2) return 'منذ سنتين';
        return `منذ ${years} سنوات`;
    } catch {
        return 'حديث';
    }
}

function extractTag(block, tag) {
    const match = block.match(new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`, 'i'));
    if (!match) return '';
    return decodeHtml(match[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1'));
}

function parseUpdateItems(updatesXml, now = Date.now()) {
    const byBook = new Map();
    const finished = new Set();
    const items = updatesXml.match(/<item>([\s\S]*?)<\/item>/g) || [];

    for (const item of items) {
        const titleText = extractTag(item, 'title');
        if (!titleText) continue;

        const finishedMatch = titleText.match(/(?:finished reading|has read)\s+['"]?(.+?)['"]?\s*$/i)
            || titleText.match(/(?:finished reading|has read)\s+(.+)/i);
        if (finishedMatch) {
            finished.add(normalizeTitle(finishedMatch[1]));
            continue;
        }

        const parsed = parseReadingUpdate(titleText);
        if (!parsed) continue;

        const title = cleanBookTitle(parsed.book);
        const norm = normalizeTitle(title);
        if (!norm || finished.has(norm)) continue;

        const pubDate = extractTag(item, 'pubDate');
        const link = extractTag(item, 'link') || GOODREADS_PROFILE;
        const pubTime = new Date(pubDate).getTime() || 0;
        const entry = {
            norm,
            title,
            percent: Math.min(100, Math.max(0, parsed.percent)),
            link,
            time: formatRelativeTime(pubDate, now),
            pubTime
        };

        const prev = byBook.get(norm);
        if (!prev || entry.percent > prev.percent || (entry.percent === prev.percent && entry.pubTime > prev.pubTime)) {
            byBook.set(norm, entry);
        }
    }

    return [...byBook.values()].sort((a, b) => b.pubTime - a.pubTime);
}

function parseShelfItems(shelfXml, now = Date.now()) {
    const results = [];
    const items = shelfXml.match(/<item>([\s\S]*?)<\/item>/g) || [];

    for (const item of items) {
        const rawTitle = extractTag(item, 'title');
        if (!rawTitle) continue;

        const title = cleanBookTitle(rawTitle);
        const pubDate = extractTag(item, 'pubDate');
        const link = extractTag(item, 'link') || GOODREADS_PROFILE;

        let percent = 1;
        const progressMatch = item.match(/user_shelf[\s\S]*?<\/item>/i) || item;
        const readMatch = progressMatch.match(/<user_reading_progress>(\d+)<\/user_reading_progress>/i)
            || item.match(/<progress>(\d+)<\/progress>/i)
            || item.match(/percent.*?(\d+)/i);
        if (readMatch) {
            percent = Math.min(100, Math.max(0, parseInt(readMatch[1], 10)));
        }

        results.push({
            norm: normalizeTitle(title),
            title,
            percent: percent || 1,
            link,
            time: formatRelativeTime(pubDate, now),
            pubTime: new Date(pubDate).getTime() || 0
        });
    }

    return results;
}

function buildGoodreadsActivities(updatesXml, shelfXml, now = Date.now()) {
    const updates = parseUpdateItems(updatesXml, now);
    const seen = new Set(updates.map((u) => u.norm));
    const merged = [...updates];

    if (merged.length < 4) {
        for (const shelf of parseShelfItems(shelfXml, now)) {
            if (seen.has(shelf.norm)) continue;
            merged.push(shelf);
            seen.add(shelf.norm);
            if (merged.length >= 4) break;
        }
    }

    return merged.slice(0, 4).map(({ title, percent, link, time }) => ({
        title,
        percent,
        link,
        time,
        status: ''
    }));
}

function getFallbackData() {
    return [
        { title: 'البداية والنهاية', percent: 1, link: GOODREADS_PROFILE, time: 'منذ شهر', status: '' },
        { title: 'Dragon rouge', percent: 1, link: GOODREADS_PROFILE, time: 'منذ 9 أشهر', status: '' },
        { title: 'الداء والدواء', percent: 1, link: GOODREADS_PROFILE, time: 'منذ 9 أشهر', status: '' },
        { title: 'いたいのいたいの、とんでゆけ', percent: 1, link: GOODREADS_PROFILE, time: 'منذ 10 أشهر', status: '' }
    ];
}

function isApiFallbackPayload(data) {
    return Array.isArray(data) && data.length === 4
        && data.some((row) => /يتعذر|تعذّر تحميل/i.test(row.title || ''));
}

async function fetchGoodreadsActivities(fetchImpl = fetch, now = Date.now()) {
    const ts = now;
    const updatesUrl = `https://www.goodreads.com/user/updates_rss/${GOODREADS_USER_ID}-hallos-purple?t=${ts}`;
    const shelfUrl = `https://www.goodreads.com/review/list_rss/${GOODREADS_USER_ID}?shelf=currently-reading&t=${ts}`;
    const headers = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' };

    const [updatesRes, shelfRes] = await Promise.all([
        fetchImpl(updatesUrl, { headers }),
        fetchImpl(shelfUrl, { headers })
    ]);

    if (!updatesRes.ok && !shelfRes.ok) {
        throw new Error(`Goodreads RSS failed: ${updatesRes.status} / ${shelfRes.status}`);
    }

    const updatesXml = updatesRes.ok ? await updatesRes.text() : '';
    const shelfXml = shelfRes.ok ? await shelfRes.text() : '';
    const results = buildGoodreadsActivities(updatesXml, shelfXml, now);

    return results.length ? results : getFallbackData();
}

module.exports = {
    GOODREADS_USER_ID,
    GOODREADS_PROFILE,
    decodeHtml,
    cleanBookTitle,
    normalizeTitle,
    parseReadingUpdate,
    formatRelativeTime,
    buildGoodreadsActivities,
    getFallbackData,
    isApiFallbackPayload,
    fetchGoodreadsActivities
};
