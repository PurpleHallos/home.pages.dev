const ANILIST_USER_ID = 7357610;
const TIME_UNIT = [
    ['year', 60 * 60 * 24 * 365],
    ['month', 60 * 60 * 24 * 30],
    ['week', 60 * 60 * 24 * 7],
    ['day', 60 * 60 * 24],
    ['hour', 60 * 60],
    ['minute', 60]
];

function timeAgo(unixSeconds) {
    const diff = Math.floor(Date.now() / 1000) - unixSeconds;
    for (const [unit, value] of TIME_UNIT) {
        const amount = Math.floor(diff / value);
        if (amount > 0) return `${amount} ${unit}${amount > 1 ? 's' : ''} ago`;
    }
    return 'just now';
}

async function loadAnilist() {
    const query = `query ($userId: Int) {
        Page(page: 1, perPage: 4) {
            activities(userId: $userId, sort: ID_DESC) {
                ... on ListActivity {
                    createdAt
                    status
                    progress
                    media {
                        coverImage { extraLarge }
                        title { english romaji }
                        siteUrl
                    }
                }
            }
        }
    }`;

    const res = await fetch('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ query, variables: { userId: ANILIST_USER_ID } })
    }).then(r => r.json());

    const activities = res.data && res.data.Page.activities;
    const cards = document.querySelectorAll('.anilist-activity');
    if (!activities || !activities.length) {
        cards.forEach(el => { el.style.display = 'none'; });
        return;
    }

    cards.forEach((el, i) => {
        const a = activities[i];
        if (!a) { el.style.display = 'none'; return; }
        el.href = a.media.siteUrl;
        el.querySelector('.aa-image').style.backgroundImage = `url(${a.media.coverImage.extraLarge})`;
        el.querySelector('.aa-status').textContent = `${a.status}${a.progress ? ' ' + a.progress : ''}`;
        el.querySelector('.aa-title').textContent = a.media.title.english || a.media.title.romaji;
        el.querySelector('.aa-time').textContent = timeAgo(a.createdAt);
    });
}

loadAnilist().catch(() => {
    document.querySelectorAll('.anilist-activity').forEach(el => { el.style.display = 'none'; });
});

function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function renderAuthor(authorEl, authors, translator) {
    const names = (authors || []).filter(Boolean);
    if (!names.length && !translator) {
        authorEl.innerHTML = '';
        return;
    }
    const links = names.map(name => `<a href="https://hardcover.app/search?q=${encodeURIComponent(name)}" target="_blank" rel="noopener noreferrer">${escapeHtml(name)}</a>`);
    let html = `By ${links.join(', ')}`;
    if (translator) {
        html += `${names.length ? ', ' : ''}<a href="https://hardcover.app/search?q=${encodeURIComponent(translator)}" target="_blank" rel="noopener noreferrer">${escapeHtml(translator)}</a> (Translator)`;
    }
    authorEl.innerHTML = html;
}

const HC_RING_CIRCUMFERENCE = 2 * Math.PI * 15.5;

async function loadHardcover() {
    const data = await fetch('/hardcover').then(r => r.json());

    const seriesEl = document.getElementById('hc-series');
    const titleEl = document.getElementById('hc-title');
    const authorEl = document.getElementById('hc-author');
    const coverImg = document.getElementById('hc-cover');
    const coverSlot = document.getElementById('hc-cover-slot');
    const progressWrap = document.getElementById('hc-progress');
    const progressFill = document.getElementById('hc-progress-fill');
    const progressHandle = document.getElementById('hc-progress-handle');
    const ringWrap = document.getElementById('hc-ring-wrap');
    const ringFg = document.getElementById('hc-ring-fg');
    const ringPercent = document.getElementById('hc-ring-percent');
    const markCurrent = document.getElementById('hc-mark-current');
    const markTotal = document.getElementById('hc-mark-total');
    const emptyEl = document.getElementById('hc-empty');

    if (!data.available || !data.reading) {
        seriesEl.style.display = 'none';
        titleEl.textContent = 'Hardcover';
        authorEl.innerHTML = '';
        progressWrap.style.display = 'none';
        ringWrap.style.display = 'none';
        emptyEl.style.display = '';
        emptyEl.textContent = data.available ? '📖 Not currently reading anything' : '📖 Hardcover unavailable';
        return;
    }

    const link = data.link || data.profileUrl;
    titleEl.href = link;
    titleEl.textContent = data.title;
    renderAuthor(authorEl, data.authors, data.translator);
    progressWrap.style.display = '';
    emptyEl.style.display = 'none';

    if (data.series) {
        seriesEl.href = link;
        seriesEl.textContent = data.series;
        seriesEl.style.display = '';
    } else {
        seriesEl.style.display = 'none';
    }

    if (data.coverUrl) {
        coverImg.src = data.coverUrl;
        coverImg.style.display = '';
        coverSlot.style.display = 'none';
    }

    const percent = data.percent ?? 0;
    progressFill.style.width = `${percent}%`;
    progressHandle.style.left = `${percent}%`;

    ringWrap.style.display = '';
    ringFg.style.strokeDashoffset = `${HC_RING_CIRCUMFERENCE * (1 - percent / 100)}`;
    ringPercent.textContent = `${percent}%`;

    const markPercent = Math.min(94, Math.max(6, percent));
    markCurrent.style.left = `${markPercent}%`;
    markCurrent.textContent = data.currentPage ?? '';
    markTotal.textContent = data.totalPages ?? '';
}

function hardcoverUnavailable() {
    document.getElementById('hc-series').style.display = 'none';
    document.getElementById('hc-title').textContent = 'Hardcover';
    document.getElementById('hc-author').innerHTML = '';
    document.getElementById('hc-progress').style.display = 'none';
    document.getElementById('hc-ring-wrap').style.display = 'none';
    const emptyEl = document.getElementById('hc-empty');
    emptyEl.style.display = '';
    emptyEl.textContent = '📖 Hardcover unavailable';
}

loadHardcover().catch(hardcoverUnavailable);
setInterval(() => loadHardcover().catch(hardcoverUnavailable), 1000 * 60);

function absTimeAgo(unixMs) {
    const diffMin = Math.floor((Date.now() - unixMs) / (1000 * 60));
    if (diffMin < 1) return 'just now';
    if (diffMin < 60) return `${diffMin} minute${diffMin === 1 ? '' : 's'} ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr} hour${diffHr === 1 ? '' : 's'} ago`;
    const diffDay = Math.floor(diffHr / 24);
    return `${diffDay} day${diffDay === 1 ? '' : 's'} ago`;
}

function formatDuration(seconds) {
    seconds = Math.max(0, Math.floor(seconds));
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${m}:${String(s).padStart(2, '0')}`;
}

let absState = { listening: false };

function renderAbsProgress() {
    if (!absState.listening) return;

    let elapsed = absState.currentTime;
    if (absState.recent) {
        elapsed += (Date.now() - absState.syncedAt) / 1000;
    }
    elapsed = Math.min(absState.duration, Math.max(0, elapsed));

    const pct = absState.duration > 0 ? (elapsed / absState.duration) * 100 : 0;
    document.getElementById('abs-progress-fill').style.width = `${pct}%`;
    document.getElementById('abs-elapsed').textContent = formatDuration(elapsed);
    document.getElementById('abs-remaining').textContent = `-${formatDuration(absState.duration - elapsed)}`;
}

setInterval(renderAbsProgress, 1000);

async function loadAudiobookshelf() {
    const data = await fetch('/audiobookshelf').then(r => r.json());

    const titleEl = document.getElementById('abs-title');
    const authorEl = document.getElementById('abs-author-name');
    const statusEl = document.getElementById('abs-status');
    const dot = document.getElementById('abs-dot');
    const coverImg = document.getElementById('abs-cover');
    const coverSlot = document.getElementById('abs-cover-slot');
    const progressWrap = document.getElementById('abs-progress');
    const emptyEl = document.getElementById('abs-empty');

    if (!data.listening) {
        titleEl.textContent = 'Audiobookshelf';
        authorEl.textContent = '';
        statusEl.textContent = 'idle';
        statusEl.className = 'online idle';
        dot.className = 'abs-dot idle';
        progressWrap.style.display = 'none';
        emptyEl.style.display = '';
        absState = { listening: false };
        return;
    }

    titleEl.textContent = data.title;
    authorEl.textContent = data.author;
    progressWrap.style.display = '';
    emptyEl.style.display = 'none';

    if (data.recent) {
        statusEl.textContent = 'Listening now';
        statusEl.className = 'online';
        dot.className = 'abs-dot';
    } else {
        statusEl.textContent = `Last listened ${absTimeAgo(data.lastUpdate)}`;
        statusEl.className = 'online idle';
        dot.className = 'abs-dot idle';
    }

    if (data.coverUrl) {
        coverImg.src = data.coverUrl;
        coverImg.style.display = '';
        coverSlot.style.display = 'none';
    }

    if (typeof data.duration === 'number' && typeof data.currentTime === 'number' && data.duration > 0) {
        absState = {
            listening: true,
            recent: data.recent,
            currentTime: data.currentTime,
            duration: data.duration,
            syncedAt: Date.now()
        };
        renderAbsProgress();
    } else {
        absState = { listening: false };
    }
}

function absUnavailable() {
    document.getElementById('abs-title').textContent = 'Audiobookshelf';
    document.getElementById('abs-author-name').textContent = '';
    document.getElementById('abs-status').textContent = 'unavailable';
    document.getElementById('abs-status').className = 'online idle';
    document.getElementById('abs-dot').className = 'abs-dot idle';
    document.getElementById('abs-progress').style.display = 'none';
    document.getElementById('abs-empty').style.display = '';
    absState = { listening: false };
}

loadAudiobookshelf().catch(absUnavailable);
setInterval(() => loadAudiobookshelf().catch(absUnavailable), 1000 * 60);

async function loadSteam() {
    const data = await fetch('/steam').then(r => r.json());

    const statusEl = document.getElementById('steam-status');
    const nameEl = document.getElementById('steam-name');
    const dot = document.getElementById('steam-dot');
    const avatarImg = document.getElementById('steam-avatar');
    const fallbackIcon = document.getElementById('steam-fallback-icon');
    const bgVideo = document.getElementById('steam-bg-video');
    const gameInfo = document.getElementById('steam-game-info');
    const gameLogo = document.getElementById('steam-game-logo');
    const playtimeEl = document.getElementById('steam-playtime');

    if (!data.available) {
        statusEl.textContent = 'offline';
        statusEl.className = '';
        dot.style.display = 'none';
        gameInfo.style.display = 'none';
        return;
    }

    nameEl.textContent = data.name;
    statusEl.textContent = data.inGame ? `Playing ${data.game}` : (data.online ? data.state : 'offline');
    statusEl.className = data.inGame ? 'in-game' : data.online ? 'online' : '';

    dot.style.display = '';
    dot.className = `steam-status-dot${data.inGame ? ' in-game' : data.online ? ' online' : ''}`;

    if (data.avatar) {
        avatarImg.src = data.avatar;
        avatarImg.style.display = '';
        fallbackIcon.style.display = 'none';
    }

    if (data.backgroundVideo && bgVideo.dataset.src !== data.backgroundVideo) {
        bgVideo.dataset.src = data.backgroundVideo;
        bgVideo.poster = data.backgroundPoster || '';
        bgVideo.src = data.backgroundVideo;
        bgVideo.style.display = '';
    } else if (!data.backgroundVideo && data.backgroundPoster) {
        document.getElementById('steam-widget').style.backgroundImage = `url(${data.backgroundPoster})`;
    }

    if (data.inGame && (data.gameHeroUrl || data.gameIconUrl)) {
        gameLogo.src = data.gameHeroUrl || data.gameIconUrl;
        playtimeEl.textContent = formatPlaytime(data.playtimeMinutes);
        gameInfo.style.display = '';
    } else {
        gameInfo.style.display = 'none';
    }
}

function formatPlaytime(minutes) {
    if (typeof minutes !== 'number') return '';
    if (minutes < 60) return `${minutes}m played`;
    const hours = minutes / 60;
    return `${hours.toFixed(1)} hrs played`;
}

function steamUnavailable() {
    document.getElementById('steam-status').textContent = 'offline';
    document.getElementById('steam-status').className = '';
    document.getElementById('steam-dot').style.display = 'none';
    document.getElementById('steam-game-info').style.display = 'none';
}

loadSteam().catch(steamUnavailable);
setInterval(() => loadSteam().catch(steamUnavailable), 1000 * 60);
