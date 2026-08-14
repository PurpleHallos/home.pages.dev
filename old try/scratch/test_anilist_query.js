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

fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query })
})
    .then((r) => r.json())
    .then((res) => {
        console.log('errors:', res.errors);
        const activities = res.data?.Page?.activities?.filter((a) => a.media)?.slice(0, 4);
        console.log('count:', activities?.length);
        activities?.forEach((x) => console.log(x.status, x.progress, x.media.title.english));
    });
