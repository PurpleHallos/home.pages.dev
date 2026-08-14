function decodeHtml(str) {
    return str.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'");
}

function parse(titleText) {
    console.log(`Input: ${titleText}`);
    
    // Cleanup quotes if any
    const cleanTitle = (t) => t.trim().replace(/^'|'$/g, '');

    // 1. Finished
    const finishedMatch = titleText.match(/(?:finished reading|has read) (.+)/i);
    if (finishedMatch) {
        return { type: 'finished', title: cleanTitle(finishedMatch[1]) };
    }

    // 2. Percent
    const percentMatch = titleText.match(/(\d+)%\s+done\s+with\s+(.+)/i);
    if (percentMatch) {
        return { type: 'percent', percent: parseInt(percentMatch[1]), title: cleanTitle(percentMatch[2]) };
    }

    // 3. Pages
    const pageMatch = titleText.match(/on page (\d+) of (\d+) of (.+)/i);
    if (pageMatch) {
        const page = parseInt(pageMatch[1]);
        const total = parseInt(pageMatch[2]);
        return { type: 'pages', percent: Math.round((page / total) * 100), title: cleanTitle(pageMatch[3]) };
    }

    // 4. Started
    const startMatch = titleText.match(/started reading (.+)/i);
    if (startMatch) {
        return { type: 'started', percent: 1, title: cleanTitle(startMatch[1]) };
    }

    return null;
}

const tests = [
    "Hallos is on page 100 of 281 of الداء والدواء",
    "Hallos started reading 'الداء والدواء'",
    "Hallos has read 'الغابة النرويجية'",
    "Hallos is currently reading 'Dragon rouge'",
    "Hallos finished reading The Great Gatsby",
    "Hallos is 50% done with 'Moby Dick'"
];

tests.forEach(t => {
    console.log(parse(t));
    console.log('---');
});
