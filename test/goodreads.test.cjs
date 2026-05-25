'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
    parseReadingUpdate,
    formatRelativeTime,
    buildGoodreadsActivities,
    cleanBookTitle,
    normalizeTitle
} = require('../functions/lib/goodreads.cjs');

const NOW = new Date('2026-05-25T12:00:00Z').getTime();

describe('parseReadingUpdate', () => {
    it('parses page progress', () => {
        const r = parseReadingUpdate('Hallos is on page 72 of 6088 of البداية والنهاية');
        assert.equal(r.book, 'البداية والنهاية');
        assert.equal(r.percent, 1);
    });

    it('parses percent done', () => {
        const r = parseReadingUpdate('Hallos is 45% done with Dragon rouge');
        assert.equal(r.percent, 45);
        assert.match(r.book, /Dragon rouge/i);
    });

    it('parses currently reading with quotes', () => {
        const r = parseReadingUpdate("Hallos is currently reading 'الداء والدواء'");
        assert.equal(cleanBookTitle(r.book), 'الداء والدواء');
        assert.equal(r.percent, 1);
    });

    it('returns null for unrelated updates', () => {
        assert.equal(parseReadingUpdate("Hallos added 'العجوزان'"), null);
    });
});

describe('formatRelativeTime', () => {
    it('returns اليوم for same day', () => {
        assert.equal(formatRelativeTime('Mon, 25 May 2026 08:00:00 GMT', NOW), 'اليوم');
    });

    it('returns منذ شهر for ~31 days ago', () => {
        assert.equal(formatRelativeTime('Fri, 24 Apr 2026 16:54:10 -0700', NOW), 'منذ شهر');
    });

    it('returns منذ 9 أشهر for older dates', () => {
        const t = formatRelativeTime('Wed, 26 Nov 2025 05:59:05 -0800', NOW);
        assert.match(t, /منذ \d+ أشهر/);
    });

    it('returns حديث for invalid date', () => {
        assert.equal(formatRelativeTime('', NOW), 'حديث');
    });
});

describe('buildGoodreadsActivities', () => {
    const updatesXml = `
    <item>
      <title>Hallos is on page 72 of 6088 of البداية والنهاية</title>
      <link>https://www.goodreads.com/review/show/111</link>
      <pubDate>Fri, 24 Apr 2026 16:54:10 -0700</pubDate>
    </item>
    <item>
      <title>Hallos is 40% done with Dragon rouge</title>
      <link>https://www.goodreads.com/review/show/222</link>
      <pubDate>Wed, 26 Nov 2025 05:59:05 -0800</pubDate>
    </item>
    <item>
      <title>Hallos is currently reading 'الداء والدواء'</title>
      <link>https://www.goodreads.com/review/show/333</link>
      <pubDate>Tue, 03 Mar 2026 06:04:37 -0800</pubDate>
    </item>
    `;

    const shelfXml = `
    <item>
      <title>いたいのいたいの、とんでゆけ</title>
      <link>https://www.goodreads.com/review/show/444</link>
      <pubDate>Mon, 01 Jan 2026 00:00:00 GMT</pubDate>
    </item>
    `;

    it('returns four books with distinct titles', () => {
        const list = buildGoodreadsActivities(updatesXml, shelfXml, NOW);
        assert.equal(list.length, 4);
        const titles = list.map((b) => b.title);
        assert.ok(titles.some((t) => t.includes('البداية')));
        assert.ok(titles.some((t) => /Dragon rouge/i.test(t)));
        assert.ok(titles.some((t) => t.includes('الداء')));
    });

    it('keeps higher percent when multiple updates exist', () => {
        const xml = `
        <item><title>Hallos is currently reading 'Dragon rouge'</title>
        <link>https://www.goodreads.com/review/show/1</link>
        <pubDate>Mon, 25 May 2026 10:00:00 GMT</pubDate></item>
        <item><title>Hallos is 55% done with Dragon rouge</title>
        <link>https://www.goodreads.com/review/show/1</link>
        <pubDate>Sun, 24 May 2026 10:00:00 GMT</pubDate></item>
        `;
        const list = buildGoodreadsActivities(xml, '', NOW);
        assert.equal(list[0].percent, 55);
    });

    it('uses varied Arabic relative times', () => {
        const list = buildGoodreadsActivities(updatesXml, shelfXml, NOW);
        const times = new Set(list.map((b) => b.time));
        assert.ok(times.size > 1, `expected varied times, got ${[...times].join(', ')}`);
        assert.ok(list.some((b) => b.time === 'منذ شهر'));
    });

    it('strips " by Author" from shelf titles', () => {
        const shelf = `
        <item>
          <title>Some Book by Jane Doe</title>
          <link>https://www.goodreads.com/review/show/9</link>
          <pubDate>Mon, 01 Jan 2026 00:00:00 GMT</pubDate>
        </item>`;
        const list = buildGoodreadsActivities('', shelf, NOW);
        assert.equal(list[0].title, 'Some Book');
    });
});

describe('normalizeTitle', () => {
    it('treats quoted titles as same book', () => {
        assert.equal(
            normalizeTitle("'Dragon rouge'"),
            normalizeTitle('Dragon rouge')
        );
    });
});
