const STATUS_CURRENTLY_READING = 2;

const COVER_PALETTE = ['1b2742', '382110', '1b2e2a', '2a1b38', '3d1e1a', '122733', '2e1b2a', '1e2a1b'];

function placeholderCover(title) {
    let hash = 0;
    for (let i = 0; i < title.length; i++) {
        hash = (hash * 31 + title.charCodeAt(i)) | 0;
    }
    const bg = COVER_PALETTE[Math.abs(hash) % COVER_PALETTE.length];
    return `https://placehold.co/200x200/${bg}/${bg}`;
}

function resizedCover(url) {
    if (!url) return url;
    return `https://images.weserv.nl/?url=${encodeURIComponent(url)}&w=520&output=webp&q=85`;
}

function getAuthors(contributions) {
    const list = contributions || [];
    const authors = list.filter(c => !c.contribution || c.contribution === 'Author').map(c => c.author && c.author.name).filter(Boolean);
    const translator = list.find(c => c.contribution === 'Translator');
    return { authors, translator: (translator && translator.author && translator.author.name) || null };
}

function formatSeries(bookSeries) {
    const list = bookSeries || [];
    const entry = list.find(s => s.featured) || list[0];
    if (!entry || !entry.series || entry.position == null) return null;
    return `#${entry.position} of ${entry.series.books_count} in ${entry.series.name}`;
}

function buildActivity(book, edition, currentPage, updatedAt) {
    const totalPages = edition && edition.pages;
    const percent = totalPages
        ? Math.min(100, Math.max(0, Math.round((currentPage / totalPages) * 100)))
        : 0;
    const { authors, translator } = getAuthors(book.contributions);

    return {
        available: true,
        reading: true,
        title: book.title,
        authors,
        translator,
        series: formatSeries(book.book_series),
        coverUrl: resizedCover(book.cached_image && book.cached_image.url) || placeholderCover(book.title),
        link: `https://hardcover.app/books/${book.slug}`,
        currentPage,
        totalPages: totalPages || null,
        percent,
        updatedAt: new Date(updatedAt).getTime()
    };
}

const BOOK_FIELDS = `
    title
    slug
    cached_image
    contributions {
        contribution
        author { name }
    }
    book_series {
        position
        featured
        series { name books_count }
    }
`;

const READ_QUERY = `query ($username: citext!) {
    user_book_reads(
        where: { user_book: { status_id: { _eq: ${STATUS_CURRENTLY_READING} }, user: { username: { _eq: $username } } } }
        order_by: { user_book: { updated_at: desc } }
        limit: 1
    ) {
        progress_pages
        user_book {
            updated_at
            book { ${BOOK_FIELDS} }
            edition { pages }
        }
    }
}`;

const SHELF_QUERY = `query ($username: citext!) {
    users(where: { username: { _eq: $username } }) {
        user_books(
            where: { status_id: { _eq: ${STATUS_CURRENTLY_READING} } }
            order_by: { updated_at: desc }
            limit: 1
        ) {
            updated_at
            book { ${BOOK_FIELDS} }
            edition { pages }
        }
    }
}`;

async function hardcoverQuery(token, query, variables) {
    return fetch('https://api.hardcover.app/v1/graphql', {
        method: 'POST',
        headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ query, variables })
    }).then(r => r.json());
}

export async function onRequestGet({ env }) {
    const token = env.HARDCOVER_API_TOKEN;
    const username = env.HARDCOVER_USERNAME;

    if (!token || !username) {
        return json({ available: false });
    }

    const profileUrl = `https://hardcover.app/@${username}`;

    try {
        const readRes = await hardcoverQuery(token, READ_QUERY, { username });
        const read = readRes.data && readRes.data.user_book_reads && readRes.data.user_book_reads[0];

        if (read) {
            const ub = read.user_book;
            return json({
                profileUrl,
                ...buildActivity(ub.book, ub.edition, read.progress_pages, ub.updated_at)
            });
        }

        const shelfRes = await hardcoverQuery(token, SHELF_QUERY, { username });
        const user = shelfRes.data && shelfRes.data.users && shelfRes.data.users[0];
        const ub = user && user.user_books && user.user_books[0];

        if (!ub) {
            return json({ available: true, reading: false, profileUrl });
        }

        return json({
            profileUrl,
            ...buildActivity(ub.book, ub.edition, 0, ub.updated_at)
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
