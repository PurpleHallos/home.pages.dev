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

function shortAgo(unixSeconds) {
    const diff = Math.floor(Date.now() / 1000) - unixSeconds;
    const units = [['y', 31536000], ['mo', 2592000], ['w', 604800], ['d', 86400], ['h', 3600], ['m', 60]];
    for (const [unit, value] of units) {
        const amount = Math.floor(diff / value);
        if (amount > 0) return `${amount}${unit} ago`;
    }
    return 'now';
}

// Poll an endpoint every `ms`, skip while the tab is hidden, refresh when it comes back.
function poll(fn, onError, ms) {
    let last = 0;
    const run = () => {
        last = Date.now();
        fn().catch(onError);
    };
    run();
    setInterval(() => {
        if (!document.hidden) run();
    }, ms);
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && Date.now() - last > ms) run();
    });
}

function hexToRgb(hex) {
    const num = parseInt(hex.replace('#', ''), 16);
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function mixColor(hex, target, amount) {
    const c = hexToRgb(hex);
    const r = Math.round(c.r + (target.r - c.r) * amount);
    const g = Math.round(c.g + (target.g - c.g) * amount);
    const b = Math.round(c.b + (target.b - c.b) * amount);
    return `rgb(${r}, ${g}, ${b})`;
}

function relativeLuminance(hex) {
    const { r, g, b } = hexToRgb(hex);
    const a = [r, g, b].map(v => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
}

const obiResize = new ResizeObserver(entries => {
    for (const entry of entries) {
        const span = entry.target.querySelector('span');
        if (span) span.style.width = `${entry.target.clientHeight}px`;
    }
});

async function loadAnilist() {
    const query = `query ($userId: Int) {
        Page(page: 1, perPage: 15) {
            activities(userId: $userId, sort: ID_DESC) {
                ... on ListActivity {
                    createdAt
                    status
                    progress
                    media {
                        id
                        type
                        coverImage { extraLarge color }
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

    const allActivities = res.data && res.data.Page.activities;
    const seenMedia = new Set();
    const activities = (allActivities || [])
        .filter(a => !/^plans to/i.test(a.status))
        .filter(a => {
            if (seenMedia.has(a.media.id)) return false;
            seenMedia.add(a.media.id);
            return true;
        })
        .slice(0, 4);
    const cards = document.querySelectorAll('.anilist-activity');
    if (!activities || !activities.length) {
        cards.forEach(el => { el.style.display = 'none'; });
        return;
    }

    cards.forEach((el, i) => {
        const a = activities[i];
        if (!a) { el.style.display = 'none'; return; }
        const title = a.media.title.english || a.media.title.romaji;
        const isManga = a.media.type === 'MANGA';
        el.href = a.media.siteUrl;
        el.querySelector('.aa-image').style.backgroundImage = `url(${a.media.coverImage.extraLarge})`;
        el.querySelector('.aa-cover-wrap').classList.toggle('manga', isManga);

        const obiEl = el.querySelector('.aa-obi');
        const obiSpan = obiEl.querySelector('span');
        const badgeEl = el.querySelector('.aa-badge');
        const coverColor = a.media.coverImage && a.media.coverImage.color;

        if (coverColor) {
            const light = mixColor(coverColor, { r: 255, g: 255, b: 255 }, 0.35);
            const dark = mixColor(coverColor, { r: 0, g: 0, b: 0 }, 0.3);
            const border = mixColor(coverColor, { r: 0, g: 0, b: 0 }, 0.55);
            const textColor = relativeLuminance(coverColor) < 0.45 ? '#f3e6d3' : '#2a1a10';
            obiEl.style.background = `linear-gradient(180deg, ${light}, ${dark})`;
            obiSpan.style.color = textColor;
            badgeEl.style.background = `linear-gradient(180deg, ${light}, ${dark})`;
            badgeEl.style.borderColor = border;
            badgeEl.style.color = textColor;
        } else {
            obiEl.style.background = '';
            obiSpan.style.color = '';
            badgeEl.style.background = '';
            badgeEl.style.borderColor = '';
            badgeEl.style.color = '';
        }

        obiSpan.style.width = `${obiEl.clientHeight}px`;
        obiResize.observe(obiEl);
        obiSpan.textContent = title;
        if (/completed/i.test(a.status)) {
            badgeEl.className = 'aa-badge tag';
            badgeEl.textContent = 'Complete';
        } else if (a.progress) {
            badgeEl.className = isManga ? 'aa-badge chapter' : 'aa-badge circle';
            badgeEl.textContent = a.progress;
        } else {
            badgeEl.className = 'aa-badge';
            badgeEl.textContent = '';
        }
        const timeEl = el.querySelector('.aa-cover-time');
        timeEl.textContent = shortAgo(a.createdAt);
        timeEl.title = timeAgo(a.createdAt);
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
    let html = names.length ? `By ${links.join(', ')}` : '';
    if (translator) {
        const translatorLink = `<a href="https://hardcover.app/search?q=${encodeURIComponent(translator)}" target="_blank" rel="noopener noreferrer">${escapeHtml(translator)}</a>`;
        html += `${html ? '<br>' : ''}Translator ${translatorLink}`;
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

poll(loadHardcover, hardcoverUnavailable, 1000 * 60);

function ratingStars(rating) {
    if (rating == null) return '';
    const full = Math.floor(rating);
    const half = rating - full >= 0.5;
    return '★'.repeat(full) + (half ? '½' : '');
}

function formatWatchedDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(`${dateStr}T00:00:00Z`);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

async function loadLetterboxd() {
    const data = await fetch('/letterboxd').then(r => r.json());

    const titleEl = document.getElementById('lb-title');
    const metaEl = document.getElementById('lb-meta');
    const reviewEl = document.getElementById('lb-review');
    const coverImg = document.getElementById('lb-cover');
    const coverSlot = document.getElementById('lb-cover-slot');
    const discImg = document.getElementById('lb-disc-cover');
    const emptyEl = document.getElementById('lb-empty');

    if (!data.available || !data.hasEntry) {
        titleEl.textContent = 'Letterboxd';
        metaEl.innerHTML = '';
        reviewEl.style.display = 'none';
        coverImg.style.display = 'none';
        coverSlot.style.display = '';
        discImg.style.display = 'none';
        emptyEl.style.display = '';
        emptyEl.textContent = data.available ? '🎬 No recent watch logged' : '🎬 Letterboxd unavailable';
        return;
    }

    emptyEl.style.display = 'none';
    titleEl.href = data.link || data.profileUrl;
    titleEl.textContent = data.year ? `${data.title} (${data.year})` : data.title;

    const metaParts = [];
    const stars = ratingStars(data.rating);
    if (stars) metaParts.push(`<span class="lb-stars">${stars}</span>`);
    if (data.watchedDate) metaParts.push(`<span>${formatWatchedDate(data.watchedDate)}</span>`);
    if (data.rewatch) metaParts.push('<span class="lb-rewatch">Rewatch</span>');
    metaEl.innerHTML = metaParts.join('');

    if (data.review) {
        reviewEl.textContent = `"${data.review}"`;
        reviewEl.style.display = '';
    } else {
        reviewEl.style.display = 'none';
    }

    if (data.posterUrl) {
        coverImg.src = data.posterUrl;
        coverImg.style.display = '';
        coverSlot.style.display = 'none';
        discImg.src = data.posterUrl;
        discImg.style.display = '';
    } else {
        coverImg.style.display = 'none';
        coverSlot.style.display = '';
        discImg.style.display = 'none';
    }
}

function letterboxdUnavailable() {
    document.getElementById('lb-title').textContent = 'Letterboxd';
    document.getElementById('lb-meta').innerHTML = '';
    document.getElementById('lb-review').style.display = 'none';
    document.getElementById('lb-cover').style.display = 'none';
    document.getElementById('lb-cover-slot').style.display = '';
    document.getElementById('lb-disc-cover').style.display = 'none';
    const emptyEl = document.getElementById('lb-empty');
    emptyEl.style.display = '';
    emptyEl.textContent = '🎬 Letterboxd unavailable';
}

poll(loadLetterboxd, letterboxdUnavailable, 1000 * 60);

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

const ABS_WAVE_BARS = 40;

function buildWaveform(seed) {
    const track = document.getElementById('abs-waveform');
    track.innerHTML = '';
    let h = 0;
    for (let i = 0; i < (seed || 'x').length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
    for (let i = 0; i < ABS_WAVE_BARS; i++) {
        h = (h * 1103515245 + 12345) & 0x7fffffff;
        const height = 25 + (h % 1000) / 1000 * 75;
        const bar = document.createElement('span');
        bar.className = 'abs-wave-bar';
        bar.style.height = `${Math.round(height)}%`;
        track.appendChild(bar);
    }
}

function updateWaveformFill(pct) {
    const bars = document.querySelectorAll('#abs-waveform .abs-wave-bar');
    const filled = Math.round((pct / 100) * bars.length);
    bars.forEach((bar, i) => bar.classList.toggle('filled', i < filled));
}

function updateChapterCaption(elapsed) {
    const chapterEl = document.getElementById('abs-chapter');
    const chapters = absState.chapters;
    if (!chapters || !chapters.length) {
        chapterEl.textContent = '';
        return;
    }
    const idx = chapters.findIndex(c => elapsed >= c.start && elapsed < c.end);
    const chapter = idx === -1 ? chapters[chapters.length - 1] : chapters[idx];
    const chapterNum = idx === -1 ? chapters.length : idx + 1;
    chapterEl.textContent = `Chapter ${chapterNum} of ${chapters.length} · ${chapter.title}`;
}

function renderAbsProgress() {
    if (!absState.listening) return;

    let elapsed = absState.currentTime;
    if (absState.recent) {
        elapsed += (Date.now() - absState.syncedAt) / 1000;
    }
    elapsed = Math.min(absState.duration, Math.max(0, elapsed));

    const pct = absState.duration > 0 ? (elapsed / absState.duration) * 100 : 0;
    updateWaveformFill(pct);
    updateChapterCaption(elapsed);
    document.getElementById('abs-elapsed').textContent = formatDuration(elapsed);
    document.getElementById('abs-remaining').textContent = `-${formatDuration(absState.duration - elapsed)}`;
}

setInterval(() => {
    if (!document.hidden) renderAbsProgress();
}, 1000);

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
    const coverWrap = document.getElementById('abs-cover-wrap');

    if (!data.listening) {
        titleEl.textContent = 'Audiobookshelf';
        authorEl.textContent = '';
        statusEl.textContent = 'idle';
        statusEl.className = 'online idle';
        dot.className = 'abs-dot idle';
        progressWrap.style.display = 'none';
        emptyEl.style.display = '';
        coverWrap.classList.remove('recent');
        coverImg.style.display = 'none';
        coverSlot.style.display = '';
        absState = { listening: false };
        return;
    }

    titleEl.textContent = data.title;
    authorEl.textContent = data.author;
    progressWrap.style.display = '';
    emptyEl.style.display = 'none';
    coverWrap.classList.toggle('recent', !!data.recent);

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

    if (absState.title !== data.title) buildWaveform(data.title);

    if (typeof data.duration === 'number' && typeof data.currentTime === 'number' && data.duration > 0) {
        absState = {
            listening: true,
            recent: data.recent,
            currentTime: data.currentTime,
            duration: data.duration,
            chapters: data.chapters,
            title: data.title,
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
    document.getElementById('abs-cover-wrap').classList.remove('recent');
    document.getElementById('abs-cover').style.display = 'none';
    document.getElementById('abs-cover-slot').style.display = '';
    absState = { listening: false };
}

poll(loadAudiobookshelf, absUnavailable, 1000 * 60);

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

poll(loadSteam, steamUnavailable, 1000 * 60);

async function loadZzz() {
    const data = await fetch('/zzz').then(r => r.json());

    const nicknameEl = document.getElementById('zzz-nickname');
    const metaEl = document.getElementById('zzz-meta');
    const agentsEl = document.getElementById('zzz-agents');
    const emptyEl = document.getElementById('zzz-empty');

    if (!data.available || !data.agents || !data.agents.length) {
        nicknameEl.textContent = 'Zenless Zone Zero';
        metaEl.textContent = data.available ? 'Showcase is empty' : 'unavailable';
        agentsEl.innerHTML = '';
        emptyEl.style.display = '';
        return;
    }

    nicknameEl.textContent = data.nickname;
    metaEl.textContent = `Lv.${data.level}${data.region ? ' · ' + data.region : ''}`;
    emptyEl.style.display = 'none';

    agentsEl.innerHTML = data.agents.map(a => `
        <div class="zzz-agent">
            <div class="zzz-agent-icon-wrap">
                ${a.iconUrl ? `<img src="${a.iconUrl}" alt="${escapeHtml(a.name)}">` : ''}
                ${a.mindscape > 0 ? `<div class="zzz-agent-mindscape">M${a.mindscape}</div>` : ''}
                <div class="zzz-agent-rank rank-${a.rank.toLowerCase()}">${a.rank}</div>
            </div>
            <div class="zzz-agent-name">${escapeHtml(a.name)}</div>
            <div class="zzz-agent-level">Lv.${a.level}</div>
        </div>
    `).join('');
}

function zzzUnavailable() {
    document.getElementById('zzz-nickname').textContent = 'Zenless Zone Zero';
    document.getElementById('zzz-meta').textContent = 'unavailable';
    document.getElementById('zzz-agents').innerHTML = '';
    document.getElementById('zzz-empty').style.display = '';
}

poll(loadZzz, zzzUnavailable, 1000 * 60 * 5);

// Respect reduced motion: keep the poster frame instead of the looping background.
const bgVideo = document.querySelector('.bg-video');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function applyMotionPreference() {
    if (!bgVideo) return;
    if (reduceMotion.matches) bgVideo.pause();
    else bgVideo.play().catch(() => {});
}
applyMotionPreference();
reduceMotion.addEventListener('change', applyMotionPreference);
