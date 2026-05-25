updateScrollPercent();
['scroll', 'resize'].forEach(e => addEventListener(e, updateScrollPercent));

function updateScrollPercent() {
    document.body.style.setProperty('--scroll', scrollY / innerHeight);
}

const bg = document.querySelector('.background');

addEventListener('touchstart', () => bg.style.setProperty('--multiplier', '0'), { once: true });

let isUpdatingBgPosition = false;
let isMouseLeft = false;

addEventListener('mousemove', ({ clientX, clientY }) => {
    if (isUpdatingBgPosition) return;
    isUpdatingBgPosition = true;
    requestAnimationFrame(() => {
        if (isMouseLeft) return isUpdatingBgPosition = false;
        bg.style.setProperty('--tx', `${20 * (clientX - innerWidth / 2) / innerWidth}px`);
        bg.style.setProperty('--ty', `${20 * (clientY - innerHeight / 2) / innerHeight}px`);
        isUpdatingBgPosition = false;
    });
});

document.addEventListener('mouseleave', () => {
    isMouseLeft = true;
    applyBackgroundTransition();
    bg.style.removeProperty('--tx');
    bg.style.removeProperty('--ty');
});

document.addEventListener('mouseenter', () => {
    isMouseLeft = false;
    applyBackgroundTransition();
});

function applyBackgroundTransition() {
    bg.style.transition = 'transform .1s linear';
    bg.addEventListener('transitionend', () => bg.style.transition = '', { once: true });
}

document.querySelector('header svg').style = `-webkit-mask-image:url('data:image/svg+xml,<!--${Math.random()}--><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 650 100"><style>@keyframes dash{0%{stroke-dashoffset:500px;opacity:0}10%{opacity:1}to{stroke-dashoffset:0;opacity:1}}text{fill:none;stroke:%23fff;stroke-width:4px;stroke-linecap:round;stroke-linejoin:round;font-family:sans-serif;font-size:70px;font-weight:800;stroke-dasharray:500px;stroke-dashoffset:500px;animation:dash 1.2s cubic-bezier(0.45,0,0.55,1) var(--delay) forwards;letter-spacing:2px}</style><text x="10" y="80" style="--delay:0.2s">P</text><text x="55" y="80" style="--delay:0.4s">u</text><text x="100" y="80" style="--delay:0.6s">r</text><text x="130" y="80" style="--delay:0.8s">p</text><text x="175" y="80" style="--delay:1.0s">l</text><text x="200" y="80" style="--delay:1.2s">e</text><text x="250" y="80" style="--delay:1.5s">H</text><text x="310" y="80" style="--delay:1.7s">a</text><text x="355" y="80" style="--delay:1.9s">l</text><text x="380" y="80" style="--delay:2.1s">l</text><text x="405" y="80" style="--delay:2.3s">o</text><text x="450" y="80" style="--delay:2.5s">s</text></svg>');`;


document.querySelector('.arrow svg').addEventListener('click', () => {
    smoothScrollTo(innerWidth > 880 ? .25 * innerHeight + 30 : .25 * innerHeight + 380);
});

function smoothScrollTo(target) {
    const { documentElement } = document;
    const start = documentElement.scrollTop;
    const startTime = performance.now();

    requestAnimationFrame(scroll);

    function scroll() {
        const time = Math.min(1, (performance.now() - startTime) / 200);
        const timeFunction = time * (2 - time);
        documentElement.scrollTop = (timeFunction * (target - start)) + start;
        if (Math.abs(documentElement.scrollTop - target) > 1) requestAnimationFrame(scroll);
    };
}

document.querySelectorAll('.overflow').forEach(e => {
    e.addEventListener('mouseenter', () => {
        if (e.scrollWidth > e.clientWidth) e.title = e.textContent.trim();
    });
});

// Function to detect if text contains Arabic characters
function containsArabic(text) {
    const arabicRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
    return arabicRegex.test(text);
}

function createArticleElement({ title, description, link, date }) {
    const titleIsArabic = containsArabic(title);
    const descIsArabic = containsArabic(description);

    const wrap = document.createElement('div');
    wrap.className = 'project';

    const a = document.createElement('a');
    a.href = link;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';

    const titleEl = document.createElement('div');
    titleEl.className = 'bold';
    titleEl.dir = titleIsArabic ? 'rtl' : 'ltr';
    titleEl.lang = titleIsArabic ? 'ar' : 'en';
    titleEl.textContent = title;

    const descEl = document.createElement('div');
    descEl.className = 'opaque';
    descEl.dir = descIsArabic ? 'rtl' : 'ltr';
    descEl.lang = descIsArabic ? 'ar' : 'en';
    descEl.textContent = description;

    const metaEl = document.createElement('div');
    metaEl.className = 'meta';

    const metaInner = document.createElement('div');

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('fill', 'currentColor');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('height', '1em');
    svg.setAttribute('width', '1em');
    svg.innerHTML = '<path d="M8 0C3.58 0 0 3.58 0 8s3.58 8 8 8 8-3.58 8-8-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6s2.69-6 6-6 6 2.69 6 6-2.69 6-6 6z"/><path d="M8 4c-.55 0-1 .45-1 1v3c0 .55.45 1 1 1s1-.45 1-1V5c0-.55-.45-1-1-1z"/><path d="M8 12c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z"/>';

    const dateEl = document.createElement('div');
    dateEl.className = 'blog-date';
    dateEl.dir = 'ltr';
    dateEl.textContent = date;

    metaInner.append(svg, dateEl);
    metaEl.appendChild(metaInner);
    a.append(titleEl, descEl, metaEl);
    wrap.appendChild(a);
    return wrap;
}

fetch('/fetchblog').then(r => r.json()).then(articles => {
    const blogContainer = document.getElementById('blog-articles');
    const list = articles && articles.length ? articles : [{
        title: 'مرحباً بك في PurpleYard',
        description: 'زر مدونتي لقراءة أحدث المقالات',
        link: 'https://purpleyard.xyz',
        date: 'Recent'
    }];
    list.forEach(article => blogContainer.appendChild(createArticleElement(article)));
}).catch(() => {
    document.getElementById('blog-articles').appendChild(createArticleElement({
        title: 'مدونة PurpleYard',
        description: 'زر مدونتي لقراءة أحدث المقالات',
        link: 'https://purpleyard.xyz',
        date: 'Visit Blog'
    }));
});

// YouTube widget functionality
fetch('/fetchyoutube').then(r => r.json()).then(video => {
    console.log('YouTube data received:', video);
    const youtubeWidget = document.querySelector('.youtube');
    
    if (video && youtubeWidget) {
        const videoTitle = youtubeWidget.querySelector('.video-title');
        const videoThumbnail = youtubeWidget.querySelector('.video-thumbnail img');
        const videoThumbnailContainer = youtubeWidget.querySelector('.video-thumbnail-container');
        const videoLink = youtubeWidget.querySelector('.content');
        
        if (videoTitle) videoTitle.textContent = video.title;
        if (videoThumbnail && video.thumbnail) {
            videoThumbnail.src = video.thumbnail;
            videoThumbnail.alt = video.title;
            videoThumbnail.onerror = () => {
                const id = video.videoUrl?.match(/(?:[?&]v=|youtu\.be\/)([^&?#/]+)/)?.[1];
                if (id) videoThumbnail.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
            };
        }
        
        if (videoThumbnailContainer && video.videoUrl) {
            videoThumbnailContainer.addEventListener('click', () => {
                window.open(video.videoUrl, '_blank');
            });
        }
        
        if (videoLink) {
            videoLink.style.cursor = 'pointer';
            videoLink.addEventListener('click', () => {
                window.open('https://www.youtube.com/@PurpleHallos', '_blank');
            });
        }
        
        if (videoTitle && video.videoUrl) {
            videoTitle.style.cursor = 'pointer';
            videoTitle.style.color = '#06b';
            videoTitle.addEventListener('click', () => {
                window.open(video.videoUrl, '_blank');
            });
        }
        
        const loadingText = youtubeWidget.querySelector('.opaque');
        if (loadingText) loadingText.textContent = 'هالوس | Hallos';
    }
}).catch(error => {
    console.error('Error fetching YouTube data:', error);
    const youtubeWidget = document.querySelector('.youtube');
    if (youtubeWidget) {
        const videoTitle = youtubeWidget.querySelector('.video-title');
        const loadingText = youtubeWidget.querySelector('.opaque');
        
        if (videoTitle) videoTitle.textContent = 'مرحباً بك في PurpleHallos';
        if (loadingText) loadingText.textContent = 'PurpleHallos';
        
        const videoLink = youtubeWidget.querySelector('.content');
        if (videoLink) {
            videoLink.style.cursor = 'pointer';
            videoLink.addEventListener('click', () => {
                window.open('https://www.youtube.com/@PurpleHallos', '_blank');
            });
        }
    }
});


const TIME_UNIT = [
    ['year', 60 * 60 * 24 * 365],
    ['month', 60 * 60 * 24 * 30],
    ['week', 60 * 60 * 24 * 7],
    ['day', 60 * 60 * 24],
    ['hour', 60 * 60],
    ['minute', 60]
];

!async function anilist() {
    try {
        const query = `query {
            Page(page: 1, perPage: 10) {
                activities(userId: 7357610, sort: ID_DESC) {
                    ... on ListActivity {
                        createdAt
                        status
                        progress
                        media {
                            coverImage { medium }
                            title { english romaji }
                            siteUrl
                        }
                    }
                }
            }
        }`;

        let activities;
        try {
            const res = await fetch('https://graphql.anilist.co', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ query })
            }).then(r => r.json());

            if (res.data && res.data.Page && res.data.Page.activities) {
                activities = res.data.Page.activities.filter(a => a.media).slice(0, 4);
            }
            if (!activities || !activities.length) throw new Error('No activities');
        } catch (error) {
            console.error('AniList error:', error);
            activities = [
                {
                    createdAt: Math.floor(Date.now() / 1000) - 3600,
                    status: 'watched',
                    progress: '12',
                    media: {
                        coverImage: { medium: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/small/bx153518-7Fds79S8N4H6.jpg' },
                        title: { english: 'Sousou no Frieren', romaji: 'Sousou no Frieren' },
                        siteUrl: 'https://anilist.co/anime/154587/Sousou-no-Frieren/'
                    }
                },
                {
                    createdAt: Math.floor(Date.now() / 1000) - 86400,
                    status: 'watched',
                    progress: '24',
                    media: {
                        coverImage: { medium: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/small/bx11061-s990v9UvU9uW.png' },
                        title: { english: 'Hunter x Hunter (2011)', romaji: 'Hunter x Hunter (2011)' },
                        siteUrl: 'https://anilist.co/anime/11061/Hunter-x-Hunter-2011/'
                    }
                },
                {
                    createdAt: Math.floor(Date.now() / 1000) - 172800,
                    status: 'watched',
                    progress: '8',
                    media: {
                        coverImage: { medium: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/small/bx16498-7396M86M986M.jpg' },
                        title: { english: 'Shingeki no Kyojin', romaji: 'Shingeki no Kyojin' },
                        siteUrl: 'https://anilist.co/anime/16498/Shingeki-no-Kyojin/'
                    }
                },
                {
                    createdAt: Math.floor(Date.now() / 1000) - 259200,
                    status: 'watched',
                    progress: '26',
                    media: {
                        coverImage: { medium: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/small/bx21087-8v8v8v8v8v8v.jpg' },
                        title: { english: 'One Punch Man', romaji: 'One Punch Man' },
                        siteUrl: 'https://anilist.co/anime/21087/One-Punch-Man/'
                    }
                }
            ];
        }

        document.querySelectorAll('.anilist .activity').forEach((a, i) => {
            if (i >= activities.length) return;
            a.href = activities[i].media.siteUrl;
        });
        document.querySelectorAll('.anilist .activity .image').forEach((el, i) => {
            if (i >= activities.length) return;
            el.style = `background-image: url(${imageProxy(activities[i].media.coverImage.medium)})`;
        });
        document.querySelectorAll('.anilist .activity .status').forEach((s, i) => {
            if (i >= activities.length) return;
            const raw = `${activities[i].status}${activities[i].progress ? ` ${activities[i].progress}` : ''}`;
            s.textContent = raw.charAt(0).toUpperCase() + raw.slice(1);
        });
        document.querySelectorAll('.anilist .activity .title').forEach((t, i) => {
            if (i >= activities.length) return;
            t.textContent = activities[i].media.title.english || activities[i].media.title.romaji;
        });
        document.querySelectorAll('.anilist .activity time').forEach((t, i) => {
            if (i >= activities.length) return;
            const now = Math.floor(Date.now() / 1000);
            const diff = now - activities[i].createdAt;
            let textContent = 'just now';

            for (const [unit, value] of TIME_UNIT) {
                const amount = Math.floor(diff / value);
                if (amount > 0) {
                    textContent = `${amount} ${unit}${amount > 1 ? 's' : ''} ago`;
                    break;
                }
            }

            t.textContent = textContent;
            t.setAttribute('datetime', new Date(activities[i].createdAt * 1000).toISOString());
            t.title = new Date(activities[i].createdAt * 1000).toLocaleString();
        });
    } catch (e) {
        console.error('AniList error:', e);
    }
}();

function createProgressRing(percent) {
    const p = Math.max(0, Math.min(100, percent));
    const r = 18;
    const circ = 2 * Math.PI * r;
    const offset = circ * (1 - p / 100);
    const ns = 'http://www.w3.org/2000/svg';

    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 44 44');
    svg.style.width = '100%';
    svg.style.height = '100%';

    const track = document.createElementNS(ns, 'circle');
    track.setAttribute('cx', '22'); track.setAttribute('cy', '22');
    track.setAttribute('r', String(r));
    track.setAttribute('fill', 'none');
    track.setAttribute('stroke', '#0001');
    track.setAttribute('stroke-width', '4');

    const ring = document.createElementNS(ns, 'circle');
    ring.setAttribute('cx', '22'); ring.setAttribute('cy', '22');
    ring.setAttribute('r', String(r));
    ring.setAttribute('fill', 'none');
    ring.setAttribute('stroke', 'var(--accent)');
    ring.setAttribute('stroke-width', '4');
    ring.setAttribute('stroke-dasharray', String(circ));
    ring.setAttribute('stroke-dashoffset', String(offset));
    ring.setAttribute('stroke-linecap', 'round');
    ring.setAttribute('transform', 'rotate(-90 22 22)');

    const text = document.createElementNS(ns, 'text');
    text.setAttribute('x', '22'); text.setAttribute('y', '22');
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('dominant-baseline', 'central');
    text.setAttribute('font-size', '10');
    text.setAttribute('font-weight', 'bold');
    text.setAttribute('fill', 'var(--accent)');
    text.textContent = `${p}%`;

    svg.append(track, ring, text);
    return svg;
}

!async function goodreads() {
    try {
        const activities = await fetch('/fetchgoodreads').then(r => r.json());
        if (!activities) return;

        const activityElements = document.querySelectorAll('.goodreads .activity');
        activityElements.forEach((el, i) => {
            if (i >= activities.length) {
                el.style.display = 'none';
                return;
            }
            const a = activities[i];
            el.href = a.link;
            
            const imageContainer = el.querySelector('.image');
            if (imageContainer) {
                imageContainer.innerHTML = ''; // Clear and style
                imageContainer.style.cssText = 'display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.03);border-radius:50%;width:44px;height:44px;min-width:44px;';
                imageContainer.appendChild(createProgressRing(a.percent));
            }

            const status = el.querySelector('.status');
            if (status) status.textContent = '';

            const title = el.querySelector('.title');
            if (title) title.textContent = a.title;

            const time = el.querySelector('time');
            if (time) time.textContent = a.time;
        });
    } catch (e) {
        console.error('Goodreads Error:', e);
    }
}();


const cache = new Map();

function refreshSteam() {
    fetch('/fetchsteam').then(r => r.json()).then(updateSteam).catch(e => {
        console.error('Steam refresh failed:', e);
        updateSteam(STEAM_DEFAULT);
    });
}

refreshSteam();
setInterval(refreshSteam, 30000);

const STEAM_DEFAULT = {
    gameName: 'Gore Screaming Show',
    gameImage: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2182690/header.jpg?t=1730123968',
    profileUrl: 'https://store.steampowered.com/app/2182690/Gore_Screaming_Show/',
    playTime: 'Currently In-Game'
};

function cleanSteamGameName(name) {
    if (!name) return '';
    return name
        .replace(/<[^>]*>/g, ' ')
        .replace(/https?:\/\/\S+/gi, '')
        .replace(/\s+/g, ' ')
        .trim();
}

function updateSteam(data) {
    if (!data) data = STEAM_DEFAULT;

    let gameName = cleanSteamGameName(data.gameName);
    if (!gameName || gameName === 'Steam Profile' || /\/app\/|\.com/i.test(gameName)) {
        gameName = STEAM_DEFAULT.gameName;
    }

    const gameImage = data.gameImage || STEAM_DEFAULT.gameImage;
    const profileUrl = data.profileUrl && !data.profileUrl.endsWith('realpurplehallos/')
        ? data.profileUrl
        : STEAM_DEFAULT.profileUrl;
    const isPlaying = data.playTime === 'Currently In-Game' || gameName !== 'غير متصل';

    const steamElement = document.querySelector('.steam');
    if (steamElement) steamElement.classList.toggle('in-game', isPlaying);

    update('.steam-status', 'textContent', isPlaying ? 'العب حالياً' : 'ستيم');
    update('.steam-handle', 'textContent', 'PurpleHallos');
    update('.steam .game-name', 'textContent', gameName);

    const gameImageEl = document.querySelector('.steam .game-image');
    if (gameImageEl) {
        gameImageEl.style.backgroundImage = `url(${gameImage})`;
        gameImageEl.style.display = 'block';
    }

    const gameLink = document.querySelector('.steam-game-info');
    if (gameLink) gameLink.href = profileUrl;
}

function imageProxy(url) {
    return url;
}

function update(selector, property, value) {
    const key = `${selector} ${property}`;
    if (cache.get(key) === value) return;

    let e = cache.get(selector);
    if (!e) cache.set(selector, e = document.querySelector(selector));
    if (['mask', 'datetime'].includes(property)) e.setAttribute(property, value);
    else e[property] = value;
    cache.set(key, value);
}

function setRpcTimestamp(timestamp = 'undefined undefined') {
    cache.set('timestamp', timestamp);

    if (timestamp === 'undefined undefined') {
        update('.discord .timestamp', 'textContent', '');
        update('.discord .timebar-container', 'style', 'display: none');
        return;
    }

    if (timestamp.includes('undefined')) {
        timestamp = Number(timestamp.split(' ')[0] === 'undefined' ? timestamp.split(' ')[1] : timestamp.split(' ')[0]);
        const diff = Math.abs(timestamp - Date.now());
        const hour = Math.floor(diff / 1000 / 60 / 60);
        const minute = Math.floor(diff / 1000 / 60) % 60;
        const second = Math.floor(diff / 1000) % 60;
        update('.discord .timestamp', 'textContent', `${hour ? `${padZero(hour)}:` : ''}${padZero(minute)}:${padZero(second)} ${timestamp > Date.now() ? 'left' : 'elapsed'}`);
        update('.discord .timebar-container', 'style', 'display: none');
        return;
    }

    const [start, end] = timestamp.split(' ').map(t => Number(t));
    const now = Date.now();
    const total = end - start;
    const current = now < end ? now - start : total;
    const progress = current / total * 100;
    const currentHour = Math.floor(current / 1000 / 60 / 60);
    const currentMinute = Math.floor(current / 1000 / 60) % 60;
    const currentSecond = Math.floor(current / 1000) % 60;
    const totalHour = Math.floor(total / 1000 / 60 / 60);
    const totalMinute = Math.floor(total / 1000 / 60) % 60;
    const totalSecond = Math.floor(total / 1000) % 60;
    update('.discord .current-time', 'textContent', `${currentHour ? `${padZero(currentHour)}:` : ''}${padZero(currentMinute)}:${padZero(currentSecond)}`);
    update('.discord .total-time', 'textContent', `${totalHour ? `${padZero(totalHour)}:` : ''}${padZero(totalMinute)}:${padZero(totalSecond)}`);
    update('.discord .timebar-progress', 'style', `width: ${Math.max(0, Math.min(100, progress))}%`);
    update('.discord .timebar-container', 'style', 'display: flex');
}

function padZero(n) {
    return n.toString().padStart(2, '0');
}

// const visitTime = new Date().setSeconds(0, 0);

/*
!function setClock() {
    const now = Date.now();
    const [month, day, year, hour, minute, second] = new Date().toLocaleString('en-US', { timeZone: 'Pacific/Gambier', hour12: false }).match(/\d+/g).map(Number);
    const hourOffset = -new Date().getTimezoneOffset() / 60;
    const utcTime = new Date(now - now % 1000 - hourOffset * 60 * 60 * 1000);
    const timezoneOffset = (new Date(year, month - 1, day, hour, minute, second) - utcTime) / 1000 / 60 / 60;
    const timezoneDiff = timezoneOffset - hourOffset;
    const myTime = new Date(now + timezoneDiff * 60 * 60 * 1000);
    const utcOffset = `${(timezoneOffset >= 0 ? '+' : '')}${Math.floor(timezoneOffset)}:${(timezoneOffset % 1 * 60).toString().padStart(2, '0')}`;

    update('.clock .hour-hand', 'style', `transform: rotate(${hour % 12 / 12 * 360 + minute / 60 * 30 + second / 60 / 60 * 30}deg)`);
    update('.clock .minute-hand', 'style', `transform: rotate(${minute / 60 * 360 + second / 60 * 6}deg)`);
    update('.clock .second-hand', 'style', `transform: rotate(${360 * Math.floor((now - visitTime) / 60 / 1000) + second / 60 * 360}deg)`);
    update('.clock .date', 'textContent', myTime.toLocaleDateString());
    update('.clock .date-container', 'datetime', myTime.toISOString().split('T')[0]);
    update('.clock .hour', 'textContent', padZero(hour));
    update('.clock .minute', 'textContent', padZero(minute));
    update('.clock .second', 'textContent', padZero(second));
    update('.clock .time-container', 'datetime', myTime.toISOString().split('T')[1].split('.')[0]);
    update('.clock .timezone-diff', 'textContent', timezoneDiff === 0 ? 'same time' : (timezoneDiff > 0 ? `${formatTimezone(timezoneDiff)} ahead` : `${formatTimezone(-timezoneDiff)} behind`));
    update('.clock .utc-offset', 'textContent', ` / UTC ${utcOffset}`);
    update('.clock .utc-offset', 'datetime', utcOffset);

    setRpcTimestamp(cache.get('timestamp'));

    setTimeout(setClock, 1000 - now % 1000);
}();
*/

function formatTimezone(timezoneDiff) {
    const hour = Math.floor(Math.abs(timezoneDiff));
    const minute = Math.abs(timezoneDiff % 1 * 60);
    return `${timezoneDiff < 0 ? '-' : ''}${hour}h${minute ? ` ${minute}m` : ''}`;
}


let isRecording = false;
let recorder;
let stream;

document.querySelector('.recorder').addEventListener('click', async () => {
    if (!isRecording) {
        stream = await navigator.mediaDevices.getDisplayMedia({ audio: true, video: { frameRate: { ideal: 60 } } });
        recorder = new MediaRecorder(stream);
        const [video] = stream.getVideoTracks();

        recorder.start();
        isRecording = true;

        video.addEventListener('ended', () => {
            recorder.stop();
            isRecording = false;
        });

        recorder.addEventListener('dataavailable', e => {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(e.data);
            a.download = 'watch if cute.webm';
            a.click();
        });
    } else {
        recorder.stop();
        stream.getTracks().forEach(track => track.stop());
        isRecording = false;
    }
});


