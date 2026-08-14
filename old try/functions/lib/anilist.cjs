'use strict';

const ANILIST_USER_ID = 7357610;
const ANILIST_PROFILE = 'https://anilist.co/user/PurpleHallos';

const ANILIST_QUERY = `query ($userId: Int) {
  Page(page: 1, perPage: 12) {
    activities(userId: $userId, sort: ID_DESC) {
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

const STATUS_AR = {
    watching: 'يشاهد',
    completed: 'أكمل',
    dropped: 'أوقف',
    planning: 'يخطط',
    paused: 'أوقف مؤقتاً',
    repeating: 'يعيد'
};

function formatStatus(status, progress) {
    const key = (status || '').toLowerCase();
    const label = STATUS_AR[key] || status || 'نشاط';
    if (progress) return `${label} ${progress}`;
    return label;
}

function formatRelativeTime(createdAt, now = Date.now()) {
    const diff = Math.floor(now / 1000) - createdAt;
    if (diff < 60) return 'الآن';
    if (diff < 3600) return `منذ ${Math.floor(diff / 60)} دقيقة`;
    if (diff < 86400) return `منذ ${Math.floor(diff / 3600)} ساعة`;
    const days = Math.floor(diff / 86400);
    if (days === 1) return 'أمس';
    if (days < 7) return `منذ ${days} أيام`;
    const weeks = Math.floor(days / 7);
    if (days < 30) {
        if (weeks === 1) return 'منذ أسبوع';
        if (weeks === 2) return 'منذ أسبوعين';
        return `منذ ${weeks} أسابيع`;
    }
    const months = Math.floor(days / 30);
    if (days < 365) {
        if (months === 1) return 'منذ شهر';
        if (months === 2) return 'منذ شهرين';
        if (months <= 10) return `منذ ${months} أشهر`;
        return `منذ ${months} شهراً`;
    }
    const years = Math.floor(days / 365);
    if (years === 1) return 'منذ سنة';
    if (years === 2) return 'منذ سنتين';
    return `منذ ${years} سنوات`;
}

function normalizeActivities(raw) {
    return raw
        .filter((a) => a && a.media && a.media.siteUrl)
        .slice(0, 4)
        .map((a) => ({
            title: a.media.title?.english || a.media.title?.romaji || 'Unknown',
            status: formatStatus(a.status, a.progress),
            coverUrl: a.media.coverImage?.medium || '',
            siteUrl: a.media.siteUrl,
            createdAt: a.createdAt,
            time: formatRelativeTime(a.createdAt)
        }));
}

function getFallbackData() {
    return [
        {
            title: 'Tomodachi Game',
            status: 'أكمل',
            coverUrl: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/small/bx153518-7Fds79S8N4H6.jpg',
            siteUrl: ANILIST_PROFILE,
            createdAt: Math.floor(Date.now() / 1000) - 86400,
            time: 'منذ أسبوعين'
        },
        {
            title: 'Classroom of the Elite',
            status: 'أكمل',
            coverUrl: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx21895-7HdH8Xu22rzd.jpg',
            siteUrl: ANILIST_PROFILE,
            createdAt: Math.floor(Date.now() / 1000) - 86400 * 3,
            time: 'منذ 3 أسابيع'
        },
        {
            title: 'JUJUTSU KAISEN Season 3',
            status: 'أكمل',
            coverUrl: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx145984-8sJlI1qxZ2QH.jpg',
            siteUrl: ANILIST_PROFILE,
            createdAt: Math.floor(Date.now() / 1000) - 86400 * 5,
            time: 'منذ 5 أسابيع'
        },
        {
            title: 'يتعذر تحميل أني ليست',
            status: 'أعد المحاولة',
            coverUrl: '',
            siteUrl: ANILIST_PROFILE,
            createdAt: Math.floor(Date.now() / 1000),
            time: 'الآن'
        }
    ];
}

async function fetchAnilistActivities(fetchImpl = fetch) {
    const res = await fetchImpl('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({
            query: ANILIST_QUERY,
            variables: { userId: ANILIST_USER_ID }
        })
    });

    if (!res.ok) {
        throw new Error(`AniList HTTP ${res.status}`);
    }

    const json = await res.json();
    if (json.errors?.length) {
        throw new Error(json.errors.map((e) => e.message).join('; '));
    }

    const raw = json.data?.Page?.activities || [];
    const list = normalizeActivities(raw);
    return list.length ? list : getFallbackData();
}

function isApiFallbackPayload(data) {
    return Array.isArray(data) && data.some((row) => /يتعذر تحميل/i.test(row.title || ''));
}

module.exports = {
    ANILIST_USER_ID,
    ANILIST_PROFILE,
    formatStatus,
    formatRelativeTime,
    normalizeActivities,
    getFallbackData,
    isApiFallbackPayload,
    fetchAnilistActivities
};
