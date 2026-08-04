export async function onRequestGet({ request, env }) {
    const base = env.ABS_URL || 'https://audiobookshelf.purplehallos.com';
    const token = env.ABS_TOKEN;
    const id = new URL(request.url).searchParams.get('id');

    if (!token || !id) {
        return new Response('not found', { status: 404 });
    }

    const res = await fetch(`${base}/api/items/${id}/cover`, {
        headers: { Authorization: `Bearer ${token}` }
    });

    if (!res.ok) {
        return new Response('not found', { status: 404 });
    }

    return new Response(res.body, {
        headers: {
            'content-type': res.headers.get('content-type') || 'image/jpeg',
            'cache-control': 'public, max-age=3600'
        }
    });
}
