const USER_ID = 7357610;

const query = `query {
  User(name: "PurpleHallos") { id name }
  Page(page: 1, perPage: 8) {
    activities(userId: ${USER_ID}, sort: ID_DESC) {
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
      ... on TextActivity {
        createdAt
        text
      }
    }
  }
}`;

async function main() {
    const res = await fetch('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ query })
    });
    const data = await res.json();

    console.log('User:', data.data?.User);
    if (data.errors) console.log('Errors:', data.errors);

    const activities = data.data?.Page?.activities || [];
    console.log('Raw count:', activities.length);

    const withMedia = activities.filter((a) => a.media);
    console.log('With media:', withMedia.length);
    for (const a of withMedia.slice(0, 4)) {
        const title = a.media?.title?.english || a.media?.title?.romaji;
        const when = new Date(a.createdAt * 1000).toISOString();
        console.log('-', a.status, a.progress || '', title, when);
    }
}

main().catch(console.error);
