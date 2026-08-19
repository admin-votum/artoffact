export default async (req) => {
  const url = new URL(req.url);
  const source = url.searchParams.get('source');

  try {
    if (source === 'gnews') {
      const key = process.env.GNEWS_API_KEY;
      if (!key) return Response.json({ articles: [] });
      const res = await fetch(
        `https://gnews.io/api/v4/top-headlines?category=science&lang=en&country=us&max=8&apikey=${key}`,
        { signal: AbortSignal.timeout(8000) }
      );
      const d = await res.json();
      return Response.json(d);
    }

    if (source === 'newsdata') {
      const key = process.env.NEWSDATA_API_KEY;
      if (!key) return Response.json({ results: [] });
      const res = await fetch(
        `https://newsdata.io/api/1/latest?apikey=${key}&language=en&category=science&size=8`,
        { signal: AbortSignal.timeout(8000) }
      );
      const d = await res.json();
      return Response.json(d);
    }

    return Response.json({ error: 'unknown source' }, { status: 400 });
  } catch (e) {
    return Response.json({ articles: [], results: [], error: e.message });
  }
};
