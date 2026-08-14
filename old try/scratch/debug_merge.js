function normalizeTitle(title) {
    return title.trim().replace(/^'|'$/g, '').toLowerCase();
}

function decodeHtml(str) {
    return str.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'");
}

async function debugMerge() {
    const userId = '187863776';
    const shelfUrl = `https://www.goodreads.com/review/list_rss/${userId}?shelf=currently-reading`;
    const updatesUrl = `https://www.goodreads.com/user/updates_rss/${userId}-hallos-purple`;

    console.log('Fetching...');
    const [shelfRes, updatesRes] = await Promise.all([
        fetch(shelfUrl),
        fetch(updatesUrl)
    ]);

    const shelfXml = await shelfRes.text();
    const updatesXml = await updatesRes.text();

    const updateItems = updatesXml.match(/<item>([\s\S]*?)<\/item>/g) || [];
    const bookMap = new Map();

    for (const item of updateItems) {
        const titleMatch = item.match(/<title>([\s\S]*?)<\/title>/i);
        let title = titleMatch ? titleMatch[1] : '';
        title = decodeHtml(title.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1').trim());
        
        console.log(`Update Title: "${title}"`);

        const pMatch = title.match(/(\d+)%\s+done\s+with\s+(.+)/i) || title.match(/on page (\d+) of (\d+) of (.+)/i) || title.match(/(?:started reading|is currently reading) (.+)/i);
        if (pMatch) {
            let book, p;
            if (pMatch[3]) { p = Math.round((parseInt(pMatch[1]) / parseInt(pMatch[2])) * 100); book = pMatch[3]; }
            else if (pMatch[2]) { p = parseInt(pMatch[1]); book = pMatch[2]; }
            else { p = 1; book = pMatch[1]; }
            
            const norm = normalizeTitle(book);
            console.log(`  Parsed Book: "${book}" (Norm: "${norm}"), Percent: ${p}`);
            if (!bookMap.has(norm)) bookMap.set(norm, p);
        }
    }

    const shelfItems = shelfXml.match(/<item>([\s\S]*?)<\/item>/g) || [];
    for (const item of shelfItems) {
        const titleMatch = item.match(/<title>([\s\S]*?)<\/title>/i);
        let title = decodeHtml((titleMatch ? titleMatch[1] : '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1').trim());
        const norm = normalizeTitle(title);
        console.log(`Shelf Book: "${title}" (Norm: "${norm}"), Match in Map: ${bookMap.has(norm)}`);
    }
}

debugMerge();
