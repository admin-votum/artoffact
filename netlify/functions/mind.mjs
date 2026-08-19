const parseJsonText = (text) => {
  const clean = text.replace(/```json|```/g, '').trim();
  const match = clean.match(/\{[\s\S]*\}/);
  return JSON.parse(match ? match[0] : clean);
};

const MODELS = {
  Claude: {
    env: 'ANTHROPIC_API_KEY',
    call: async (prompt, content, timeoutMs) => {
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
          system: prompt,
          messages: [{ role: 'user', content }],
        }),
        signal: AbortSignal.timeout(timeoutMs || 12000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = await res.json();
      return d.content[0].text;
    },
  },
  ChatGPT: {
    env: 'OPENAI_API_KEY',
    call: async (prompt, content, timeoutMs) => {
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
            { role: 'system', content: prompt },
            { role: 'user', content },
          ],
        }),
        signal: AbortSignal.timeout(timeoutMs || 12000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = await res.json();
      return d.choices[0].message.content;
    },
  },
  Gemini: {
    env: 'GEMINI_API_KEY',
    call: async (prompt, content, timeoutMs) => {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${prompt}\n\n${content}` }] }],
          generationConfig: { maxOutputTokens: 400, temperature: 0.1 },
        }),
        signal: AbortSignal.timeout(timeoutMs || 12000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = await res.json();
      return d.candidates[0].content.parts[0].text;
    },
  },
  DeepSeek: {
    env: 'DEEPSEEK_API_KEY',
    call: async (prompt, content, timeoutMs) => {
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
            { role: 'system', content: prompt },
            { role: 'user', content },
          ],
        }),
        signal: AbortSignal.timeout(timeoutMs || 12000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = await res.json();
      return d.choices[0].message.content;
    },
  },
};

export default async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }

  const { model, prompt, content, format, timeoutMs } = await req.json().catch(() => ({}));
  const m = MODELS[model];
  if (!m || !process.env[m.env]) {
    return Response.json({ error: 'model unavailable' }, { status: 400 });
  }

  try {
    const text = await m.call(prompt, content, timeoutMs);
    if (format === 'json') {
      return Response.json(parseJsonText(text));
    }
    return new Response(text, { headers: { 'Content-Type': 'text/plain' } });
  } catch (e) {
    return new Response(null, { status: 502 });
  }
};
