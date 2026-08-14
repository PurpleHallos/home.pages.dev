'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createRequire } = require('module');
const path = require('path');

const requireFromFunctions = createRequire(path.join(__dirname, '../functions/fetchgoodreads.js'));

describe('fetchgoodreads Cloudflare handler', () => {
    it('loads lib from functions/lib (deploy path)', () => {
        const lib = requireFromFunctions('./lib/goodreads.cjs');
        assert.equal(typeof lib.fetchGoodreadsActivities, 'function');
    });

    it('onRequestGet returns JSON array', async () => {
        const mod = await import('../functions/fetchgoodreads.js');
        const res = await mod.onRequestGet();
        assert.equal(res.status, 200);
        assert.match(res.headers.get('content-type') || '', /application\/json/i);

        const data = await res.json();
        assert.ok(Array.isArray(data));
        assert.ok(data.length >= 1);
        assert.ok(data[0].title);
        assert.ok(data[0].time);
        assert.ok(!/يتعذر|تعذّر تحميل/i.test(data.map((r) => r.title).join(' ')));
    });
});
