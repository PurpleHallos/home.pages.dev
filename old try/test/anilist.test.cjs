'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
    formatStatus,
    formatRelativeTime,
    normalizeActivities,
    isApiFallbackPayload
} = require('../functions/lib/anilist.cjs');

const NOW = Math.floor(new Date('2026-05-25T12:00:00Z').getTime() / 1000);

describe('formatStatus', () => {
    it('maps watching with episode progress', () => {
        assert.equal(formatStatus('watching', '5'), 'يشاهد 5');
    });

    it('maps completed without progress', () => {
        assert.equal(formatStatus('completed', null), 'أكمل');
    });
});

describe('formatRelativeTime', () => {
    it('returns Arabic week label', () => {
        const created = NOW - 86400 * 18;
        assert.equal(formatRelativeTime(created, NOW * 1000), 'منذ أسبوعين');
    });
});

describe('normalizeActivities', () => {
    it('keeps only list activities with media', () => {
        const raw = [
            {
                createdAt: NOW,
                status: 'completed',
                progress: null,
                media: {
                    coverImage: { medium: 'https://example.com/a.jpg' },
                    title: { english: 'Tomodachi Game' },
                    siteUrl: 'https://anilist.co/anime/1'
                }
            },
            { createdAt: NOW, text: 'hello' }
        ];
        const list = normalizeActivities(raw);
        assert.equal(list.length, 1);
        assert.equal(list[0].title, 'Tomodachi Game');
        assert.equal(list[0].status, 'أكمل');
    });
});

describe('isApiFallbackPayload', () => {
    it('detects error fallback row', () => {
        assert.equal(isApiFallbackPayload([{ title: 'يتعذر تحميل أني ليست' }]), true);
    });
});
