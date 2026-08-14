
function decodeHtml(str) {
    return str.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'");
}

async function getReadingList() {
    const rssUrl = 'https://www.goodreads.com/user/updates_rss/187863776-hallos-purple';
    try {
        const response = await fetch(rssUrl);
        const xml = await response.text();
        const items = xml.match(/<item>([\s\S]*?)<\/item>/g) || [];
        const seen = new Set();
        const results = [];

        for (const item of items) {
            const titleMatch = item.match(/<title>([\s\S]*?)<\/title>/i);
            let titleText = titleMatch ? titleMatch[1] : '';
            titleText = titleText.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1').trim();
            titleText = decodeHtml(titleText);

            // 1. Finished
            const finishedMatch = titleText.match(/(?:finished reading|has read) (.+)/i);
            if (finishedMatch) {
                seen.add(finishedMatch[1].trim().replace(/^'|'$/g, ''));
                continue;
            }

            let bookTitle = '';
            let percent = null;

            // 2. Percent
            const percentMatch = titleText.match(/(\d+)%\s+done\s+with\s+(.+)/i);
            if (percentMatch) {
                percent = parseInt(percentMatch[1]);
                bookTitle = percentMatch[2].trim().replace(/^'|'$/g, '');
            }

            // 3. Pages
            if (!bookTitle) {
                const pageMatch = titleText.match(/on page (\d+) of (\d+) of (.+)/i);
                if (pageMatch) {
                    percent = Math.round((parseInt(pageMatch[1]) / parseInt(pageMatch[2])) * 100);
                    bookTitle = pageMatch[3].trim().replace(/^'|'$/g, '');
                }
            }

            // 4. Started
            if (!bookTitle) {
                const startMatch = titleText.match(/started reading (.+)/i);
                if (startMatch) {
                    percent = 1;
                    bookTitle = startMatch[1].trim().replace(/^'|'$/g, '');
                }
            }

            if (!bookTitle || seen.has(bookTitle) || percent === null) continue;
            seen.add(bookTitle);
            results.push({ title: bookTitle, percent });
            if (results.length >= 4) break;
        }
        console.log(JSON.stringify(results, null, 2));
    } catch (e) {
        console.error(e);
    }
}

getReadingList();
