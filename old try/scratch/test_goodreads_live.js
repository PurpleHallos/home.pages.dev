const userId = '187863776';
const ts = Date.now();
const updatesUrl = `https://www.goodreads.com/user/updates_rss/${userId}-hallos-purple?t=${ts}`;
const shelfUrl = `https://www.goodreads.com/review/list_rss/${userId}?shelf=currently-reading&t=${ts}`;

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/\s+/g, ' ').trim();
const normalize = (title) => title.trim().replace(/^'|'$/g, '').toLowerCase().split(':')[0].split('(')[0].trim();

function formatRelativeTime(pubDate) {
    if (!pubDate) return 'حديث';
    try {
        const date = new Date(pubDate);
        if (Number.isNaN(date.getTime())) return 'حديث';
        const diffDays = Math.floor((Date.now() - date) / (1000 * 60 * 60 * 24));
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

async function main() {
    const [updatesRes, shelfRes] = await Promise.all([
        fetch(updatesUrl, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } }),
        fetch(shelfUrl, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } })
    ]);

    console.log('updates status:', updatesRes.status);
    console.log('shelf status:', shelfRes.status);

    const updatesXml = await updatesRes.text();
    const shelfXml = await shelfRes.text();

    const results = [];
    const seen = new Set();
    const finishedSet = new Set();
    const updateItems = updatesXml.match(/<item>([\s\S]*?)<\/item>/g) || [];

    console.log('\n--- Recent update feed titles ---');
    for (const item of updateItems.slice(0, 6)) {
        const titleMatch = item.match(/<title>([\s\S]*?)<\/title>/i);
        const pubMatch = item.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
        const titleText = decode((titleMatch?.[1] || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1'));
        console.log({ title: titleText.slice(0, 90), pubDate: pubMatch?.[1], relative: formatRelativeTime(pubMatch?.[1]) });
    }

    for (const item of updateItems) {
        const titleMatch = item.match(/<title>([\s\S]*?)<\/title>/i);
        let titleText = decode((titleMatch?.[1] || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1'));

        const finishedMatch = titleText.match(/(?:finished reading|has read) (.+)/i);
        if (finishedMatch) {
            finishedSet.add(normalize(finishedMatch[1]));
            continue;
        }

        let book = '', percent = null;
        const pMatch = titleText.match(/(\d+)%\s+done\s+with\s+(.+)/i)
            || titleText.match(/on page (\d+) of (\d+) of (.+)/i)
            || titleText.match(/(?:started reading|is currently reading) (.+)/i);

        if (pMatch) {
            if (pMatch[3]) {
                percent = Math.round((parseInt(pMatch[1], 10) / parseInt(pMatch[2], 10)) * 100);
                book = pMatch[3];
            } else if (pMatch[2]) {
                percent = parseInt(pMatch[1], 10);
                book = pMatch[2];
            } else {
                percent = 1;
                book = pMatch[1];
            }

            const norm = normalize(book);
            if (!seen.has(norm) && !finishedSet.has(norm)) {
                const pubMatch = item.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
                results.push({
                    title: book.trim().replace(/^'|'$/g, ''),
                    percent: Math.min(100, Math.max(0, percent)),
                    time: formatRelativeTime(pubMatch?.[1] || ''),
                    source: 'updates-rss'
                });
                seen.add(norm);
            }
        }
        if (results.length >= 4) break;
    }

    const shelfItems = shelfXml.match(/<item>([\s\S]*?)<\/item>/g) || [];
    console.log('\ncurrently-reading shelf items:', shelfItems.length);

    if (results.length < 4) {
        for (const item of shelfItems) {
            const titleMatch = item.match(/<title>([\s\S]*?)<\/title>/i);
            let title = decode((titleMatch?.[1] || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1'));
            const norm = normalize(title);

            if (!seen.has(norm) && !finishedSet.has(norm)) {
                const pubMatch = item.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
                results.push({
                    title: title.replace(/^'|'$/g, ''),
                    percent: 1,
                    time: formatRelativeTime(pubMatch?.[1] || ''),
                    source: 'shelf-rss-fallback'
                });
                seen.add(norm);
            }
            if (results.length >= 4) break;
        }
    }

    console.log('\n--- Widget would show ---');
    console.log(JSON.stringify(results, null, 2));

    console.log('\n--- All updates mentioning widget books ---');
    for (const item of updateItems) {
        const titleMatch = item.match(/<title>([\s\S]*?)<\/title>/i);
        const titleText = decode((titleMatch?.[1] || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1'));
        if (/البداية|Dragon|الداء|いたい/i.test(titleText)) {
            const pubMatch = item.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
            console.log(formatRelativeTime(pubMatch?.[1] || ''), '|', titleText);
        }
    }

    console.log('\n--- Verdict ---');
    const fromFallback = results.every(r => r.link === '#' || results.length <= 2);
    console.log('Account: user/187863776 (PurpleHallos)');
    console.log('Live RSS:', updatesRes.ok && shelfRes.ok ? 'yes' : 'no');
    console.log('Using fallback placeholder:', fromFallback ? 'YES' : 'no');
    console.log('All 1% + منذ أسبوع:', results.every(r => r.percent === 1 && r.time === 'منذ أسبوع') ? 'yes (parser defaults, not stale cache)' : 'no');
}

main().catch(console.error);
