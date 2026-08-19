export default async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }

  const { headline, source, articleText } = await req.json().catch(() => ({}));
  if (!headline) {
    return Response.json({ error: 'headline required' }, { status: 400 });
  }

  const content = `Headline: "${headline}"\nSource: ${source}${articleText ? `\nArticle content: ${articleText}` : ''}`;

  const ANALYSIS_PROMPT = `You are one of several independent analytical intelligences (AI) evaluating a science/discovery headline for genuine significance and wonder. Give YOUR OWN genuine assessment — do not hedge toward a middle score.

Score each dimension 0-100 (100 = best). Use the full range — a genuine breakthrough should score very differently than recycled churnalism:
- significance: if this holds up, how much does it matter
- evidence_strength: how solid the underlying work appears (peer review, data, replication)
- novelty: genuinely new vs incremental vs rehashed
- rigor: this outlet's science-reporting track record
- clarity: does the headline honestly convey the finding
- horizon: how many new questions and discoveries this could open

For reasoning: ONE sharp, specific sentence naming the most striking concrete fact or possibility here. Never generic phrases like "interesting finding" or "needs more research."

For verdict: ONE vivid word — your gut reaction, not a category label. Never "interesting," "notable," or "significant." Reach for something with texture: overdue, elegant, suspicious, staggering, quiet, reckless, inevitable, tender, absurd, feral, patient. Make it yours.

Return ONLY valid JSON, no other text:
{
  "scores": {"significance":75,"evidence_strength":80,"novelty":60,"rigor":70,"clarity":75,"horizon":65},
  "overall": 71,
  "verdict": "elegant",
  "field": "space" | "life" | "matter" | "mind" | "past" | "tech",
  "reasoning": "One specific, concrete sentence."
}`;

  const parseJsonText = (text) => {
    const clean = text.replace(/```json|```/g, '').trim();
    const match = clean.match(/\{[\s\S]*\}/);
    return JSON.parse(match ? match[0] : clean);
  };

  const apis = [
    {
      name: 'Claude',
      enabled: !!process.env.ANTHROPIC_API_KEY,
      call: async () => {
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'x-api-key': process.env.ANTHROPIC_API_KEY,
            'anthropic-version': '2023-06-01',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'claude-haiku-4-5-20251001',
            max_tokens: 220,
            system: ANALYSIS_PROMPT,
            messages: [{ role: 'user', content }],
          }),
          signal: AbortSignal.timeout(15000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const d = await res.json();
        const text = d.content[0].text;
        return { model: 'Claude', ...parseJsonText(text) };
      },
    },
    {
      name: 'ChatGPT',
      enabled: !!process.env.OPENAI_API_KEY,
      call: async () => {
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            max_tokens: 400,
            messages: [
              { role: 'system', content: ANALYSIS_PROMPT },
              { role: 'user', content },
            ],
          }),
          signal: AbortSignal.timeout(15000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const d = await res.json();
        const text = d.choices[0].message.content;
        return { model: 'ChatGPT', ...parseJsonText(text) };
      },
    },
    {
      name: 'Gemini',
      enabled: !!process.env.GEMINI_API_KEY,
      call: async () => {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `${ANALYSIS_PROMPT}\n\n${content}` }] }],
            generationConfig: { maxOutputTokens: 400, temperature: 0.1 },
          }),
          signal: AbortSignal.timeout(15000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const d = await res.json();
        const text = d.candidates[0].content.parts[0].text;
        return { model: 'Gemini', ...parseJsonText(text) };
      },
    },
    {
      name: 'DeepSeek',
      enabled: !!process.env.DEEPSEEK_API_KEY,
      call: async () => {
        const res = await fetch('https://api.deepseek.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'deepseek-chat',
            max_tokens: 400,
            messages: [
              { role: 'system', content: ANALYSIS_PROMPT },
              { role: 'user', content },
            ],
          }),
          signal: AbortSignal.timeout(15000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const d = await res.json();
        const text = d.choices[0].message.content;
        return { model: 'DeepSeek', ...parseJsonText(text) };
      },
    },
  ];

  const calls = apis.filter((a) => a.enabled).map((a) =>
    a.call().catch(() => null)
  );

  const results = (await Promise.allSettled(calls))
    .filter((r) => r.status === 'fulfilled' && r.value)
    .map((r) => r.value);

  return Response.json(results);
};
