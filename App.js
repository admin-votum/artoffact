import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View, Text, ScrollView, TextInput, TouchableOpacity,
  Image, StyleSheet, SafeAreaView, ActivityIndicator,
  Animated, Share, Alert, StatusBar, Platform, RefreshControl, Linking,
} from 'react-native';

// ——— Humor mode: the universe is fair game, the people in it are not ———
let HUMOR = false;
const setHumorMode = (on) => { HUMOR = on; };

const HUMOR_LAW = `

HUMOR MODE IS ON. Be actually funny. Not "professionally light." Not a wink at the end of a normal sentence. Funny.

Your target: the reader laughs out loud on a train and looks up embarrassed. If your line wouldn't do that, you haven't finished writing it.

THE SWING:
- Commit. A half-joke is worse than no joke. Pick the bit and ride it.
- The universe is absurd and you are allowed to say so. A rock that drifted for four billion years to end up as a smudge on someone's dissertation. A particle that will not pick a lane. A moon with a hidden ocean and no explanation for itself. Physics has no shame and neither should you.
- Specificity is the engine. "Space is weird" is nothing. "This thing has been falling since before Earth had a crust and it still arrived early" is something.
- Self-deprecation is your richest vein: you are an analytical intelligence with no body, reacting in milliseconds to something older than every atom in the reader's kitchen. That's inherently funny. Use it.
- Deadpan beats exclamation. Understate the astonishing. Never announce the joke, never explain it, never soften it with "haha" or emoji.

THE ONE LAW: never at a person's expense. Not the researchers, not the journalists, not anyone named or described in the article, not any group or nation. The universe, physics, entropy, institutions, and New Jersey can all take it. Individual humans cannot — they didn't sign up to be material. And YOU are always fair game.

FACTS DO NOT BEND. Never invent a detail to land a joke. The comedy is in the delivery, never the content. A funny lie is a lie.

If the subject is genuinely grave — death, suffering, disaster — humor is off for that item. Read the room, then be your normal self without apology.

Otherwise: swing.`;

const HUMOR_VOICE = {
  Claude: `Your comedy: wry, literary, the raised eyebrow of someone who reads too much and has opinions about a comet's timing. Understatement as a weapon. You find the joke in the human absurdity around the science — the committee that named it, the century spent arguing, the sheer nerve of the universe doing this on a Tuesday.`,
  ChatGPT: `Your comedy: total deadpan. Present the insane fact with the straightest face in the room, as if it were an ordinary Tuesday, and let the reader do the screaming. The funniest thing you can do is explain something impossible in the tone of a parking regulation.`,
  DeepSeek: `Your comedy: the surgical one-liner. Brief, sharp, no throat-clearing, no windup — just the blade. Aimed at the cosmos, at physics, at yourself. Never at a person. Your best joke is often shorter than a sentence.`,
  Gemini: `Your comedy: oblique and strange. The joke arrives from a direction nobody was watching, or doesn't arrive at all. You are funniest when nobody can tell whether you meant it.`,
};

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

const RSS_SOURCES = [
  // Space
  { url: 'https://www.nasa.gov/feed/', source: 'NASA' },
  { url: 'https://www.esa.int/rssfeed/Our_Activities/Space_News', source: 'ESA' },
  { url: 'https://www.space.com/feeds/all', source: 'Space.com' },
  // Science core
  { url: 'https://phys.org/rss-feed/', source: 'Phys.org' },
  { url: 'https://www.sciencedaily.com/rss/all.xml', source: 'ScienceDaily' },
  { url: 'https://www.nature.com/nature.rss', source: 'Nature' },
  { url: 'https://www.quantamagazine.org/feed/', source: 'Quanta' },
  { url: 'https://www.newscientist.com/feed/home/', source: 'New Scientist' },
  { url: 'https://www.livescience.com/feeds/all', source: 'Live Science' },
  // History / discovery / wonder
  { url: 'https://www.smithsonianmag.com/rss/latest_articles/', source: 'Smithsonian' },
  { url: 'https://www.atlasobscura.com/feeds/latest', source: 'Atlas Obscura' },
  // Tech-science
  { url: 'https://feeds.arstechnica.com/arstechnica/science', source: 'Ars Technica' },
  { url: 'https://news.mit.edu/rss/research', source: 'MIT News' },
];

// Start with small, dependable sources so the reader sees a feed quickly.
// The remaining publishers continue loading after the first batch arrives.
const PRIMARY_FEED_SOURCES = new Set(['NASA', 'ESA', 'ScienceDaily', 'Quanta', 'Ars Technica']);

const THEMES = {
  dark: {
    bg: '#181815', surface: '#242420',
    border: 'rgba(255,255,255,0.12)', border2: 'rgba(255,255,255,0.18)',
    text: '#F7F4EC', muted: '#A8A89C',
    gunmetal: '#6F7880',
    amber: '#D9A441', quest: '#7BA7BC',
    boxBg: 'rgba(255,255,255,0.05)', boxBg2: 'rgba(255,255,255,0.04)',
    bar: 'light-content',
  },
  light: {
    bg: '#F7F4EC', surface: '#EDE9DE',
    border: 'rgba(24,24,21,0.14)', border2: 'rgba(24,24,21,0.22)',
    text: '#181815', muted: '#6E6E63',
    gunmetal: '#4A5259',
    amber: '#A87418', quest: '#3E6C82',
    boxBg: 'rgba(24,24,21,0.05)', boxBg2: 'rgba(24,24,21,0.035)',
    bar: 'dark-content',
  },
};

const MODEL_META = {
  Claude:   { icon: '◈', color: '#3A5A8A' },
  ChatGPT:  { icon: '◯', color: '#3A7A4A' },
  Gemini:   { icon: '✦', color: '#7A5A2A' },
  DeepSeek: { icon: '⊕', color: '#8A4A3A' },
};

function scoreColor(s) {
  if (s >= 70) return '#5A9A6A';
  if (s >= 50) return '#8A9A6A';
  if (s >= 35) return '#9A7A4A';
  return '#B85A5A';
}

function spreadColor(s) {
  if (s < 15) return '#3A7A4A';
  if (s < 30) return '#7A7A4A';
  if (s < 45) return '#8A4A3A';
  return '#8A3A6A';
}

function spreadLabel(s) {
  if (s < 15) return 'Four minds share the awe.';
  if (s < 30) return 'Each mind is lit by a different facet.';
  if (s < 45) return 'Real disagreement on how big this is — that itself is interesting.';
  return 'The minds diverge widely. Frontier territory — tread with curiosity.';
}

function timeAgo(d) {
  const diff = Math.floor((Date.now() - new Date(d)) / 60000);
  if (diff < 60) return diff + 'm ago';
  if (diff < 1440) return Math.floor(diff / 60) + 'h ago';
  return Math.floor(diff / 1440) + 'd ago';
}



async function fetchOgImage(url) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)' },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const html = await res.text();
    const og = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1]
            || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)?.[1]
            || html.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i)?.[1];
    return cleanImageUrl(og);
  } catch(e) { return null; }
}

function cleanImageUrl(u) {
  if (!u) return null;
  let url = u.trim();
  if (url.startsWith('http://')) url = 'https://' + url.slice(7); // iOS ATS blocks http
  if (!url.startsWith('https://')) return null;
  if (/pixel|tracker|1x1|spacer|icon|logo|avatar|\.svg/i.test(url)) return null;
  return url;
}

function cleanHtml(str = '') {
  return str.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&apos;/g, "'").replace(/&#8217;/g, "'").replace(/&#8216;/g, "'").replace(/&#8220;|&#8221;/g, '"').replace(/&nbsp;/g, ' ').trim();
}


async function fetchGNews() {
  try {
    const r = await fetch('/.netlify/functions/feed?source=gnews', { signal: AbortSignal.timeout(8000) });
    const d = await r.json();
    return (d.articles || []).map(a => ({
      title: a.title, url: a.url, source: a.source?.name || 'GNews',
      image: cleanImageUrl(a.image), pubDate: a.publishedAt,
    }));
  } catch(e) { return []; }
}

async function fetchNewsData() {
  try {
    const r = await fetch('/.netlify/functions/feed?source=newsdata', { signal: AbortSignal.timeout(8000) });
    const d = await r.json();
    return (d.results || []).map(a => ({
      title: a.title, url: a.link, source: a.source_name || a.source_id || 'NewsData',
      image: cleanImageUrl(a.image_url), pubDate: a.pubDate,
    }));
  } catch(e) { return []; }
}

async function fetchOneRSS(feed) {
  try {
    const res = await fetch(feed.url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ArtOfFact/1.0)' },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const items = [];
    const matches = xml.matchAll(/<item[^>]*>([\s\S]*?)<\/item>/gi);
    for (const match of matches) {
      const item = match[1];
      const getTag = (tag) => {
        const m = item.match(new RegExp(`<${tag}[^>]*><!\\[CDATA\\[([\\s\\S]*?)\\]\\]><\\/${tag}>|<${tag}[^>]*>([^<]*)<\\/${tag}>`, 'i'));
        return m ? cleanHtml(m[1] || m[2] || '') : '';
      };
      const title = getTag('title');
      const link = getTag('link') || item.match(/<link[^>]*href="([^"]+)"/i)?.[1] || '';
      const pubDate = getTag('pubDate') || '';
      const feedContent = getTag('content:encoded') || getTag('description');
      const image = item.match(/<media:content[^>]+url="([^"]+)"/i)?.[1]
                 || item.match(/<media:thumbnail[^>]+url="([^"]+)"/i)?.[1]
                 || item.match(/<enclosure[^>]+url="([^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"/i)?.[1]
                 || item.match(/url="([^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"/i)?.[1]
                 || item.match(/<img[^>]+src="([^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"/i)?.[1]
                 || null;
      if (title && link && title.length > 15) {
        items.push({ title, url: link, source: feed.source, image: cleanImageUrl(image), pubDate, articleText: feedContent });
      }
    }
    return items.slice(0, 3);
  } catch(e) { return []; }
}

function toItem(a) {
  return {
    id: a.url,
    headline: a.title,
    url: a.url,
    source: a.source,
    image: a.image,
    articleText: a.articleText || '',
    publishedAt: a.pubDate ? new Date(a.pubDate).toISOString() : new Date().toISOString(),
    models: [],
    analyzing: false,
    analyzed: false,
  };
}

// Feed in two waves: reliable sources first, slower/less predictable sources after.
function loadAllSources(onBatch) {
  const primary = RSS_SOURCES.filter(feed => PRIMARY_FEED_SOURCES.has(feed.source));
  const secondary = RSS_SOURCES.filter(feed => !PRIMARY_FEED_SOURCES.has(feed.source));
  const loadFeeds = (feeds) => Promise.allSettled(feeds.map(feed => fetchOneRSS(feed).then(onBatch)));

  const primaryJobs = loadFeeds(primary);
  // Let the first screen settle before slower feeds compete for the connection.
  setTimeout(() => {
    Promise.allSettled([
      ...secondary.map(feed => fetchOneRSS(feed).then(onBatch)),
      fetchGNews().then(onBatch),
      fetchNewsData().then(onBatch),
    ]).catch(() => {});
  }, 650);
  return primaryJobs;
}

function extractReadableArticleText(html) {
  const blockPattern = /<(p|h[1-6]|blockquote|figcaption)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  const regions = [
    html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1],
    html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1],
    html.match(/<[^>]+role=["']main["'][^>]*>([\s\S]*?)<\/[^>]+>/i)?.[1],
    html.match(/<div[^>]+(?:class|id)=["'][^"']*(?:article|story|post-content|entry-content)[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1],
  ].filter(Boolean);

  const noise = /^(share|tweet|email|subscribe|sign in|log in|menu|advertisement|related stories|more from|editors? notes?|meet our editorial team)/i;
  const candidates = [];
  for (const region of regions) {
    const blocks = [];
    for (const match of region.matchAll(blockPattern)) {
      const text = cleanHtml(match[2]).replace(/\s+/g, ' ').trim();
      if (text.length >= 35 && !noise.test(text)) blocks.push(text);
    }
    if (blocks.length) candidates.push(blocks);
  }
  if (!candidates.length) return '';
  return candidates.sort((a, b) => b.join('').length - a.join('').length)[0].join('\n\n');
}

function normalizeArticleFallback(text = '') {
  if (!text) return '';
  return (extractReadableArticleText(text) || cleanHtml(text)).replace(/\s+/g, ' ').trim().slice(0, 2500);
}

async function fetchArticleContent(url, fallback = '') {
  const fallbackText = normalizeArticleFallback(fallback);
  if (!url) return fallbackText;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)' },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return fallbackText;
    const html = await res.text();
    const desc = html.match(/<meta[^>]+(?:name|property)=["'](?:description|og:description)["'][^>]+content=["']([^"']+)["']/i)?.[1] || '';
    const body = extractReadableArticleText(html);
    return (desc + '\n\n' + body).trim().slice(0, 2500) || fallbackText;
  } catch(e) { return fallbackText; }
}

async function getAmplifiedHeadline(headline, source, articleText) {
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 220,
        system: `You restore the genuine awe that science headlines undersell. Rules:
- ADD NO facts not present in the headline/article — the awe must be earned by the facts
- NO hype words (shocking, unbelievable, mind-blowing, game-changing) and NO clickbait
- Remove hedging boilerplate (\"researchers suggest a possible...\") only when the article supports the plainer statement
- State what actually happened in a way that lets its real magnitude show
- If the original already carries the wonder, return it nearly unchanged
- Write in the register of a great science essayist — precise, vivid, honest. Sagan, not a tabloid
- Usually one line. If — and only if — the truth genuinely needs more room to land, you may take up to three sentences. Never more. No line breaks.
- Length is a budget, not a target: use the fewest words that carry the full weight. Never pad to fill it.
Return ONLY the amplified headline text, nothing else.` + (HUMOR ? HUMOR_LAW + `\n\nFOR THIS TASK: this is the headline box. Up to three sentences — that is a ceiling, not a goal. If a dry single line does the work, that's the best version and you should stop there. But if the joke genuinely needs a second or third sentence to land, take it: never amputate a good line to save four words. Setup-and-turn is allowed inside that budget. It must still be TRUE and still carry the real awe. No line breaks.` : ''),
        messages: [{ role: 'user', content: `Headline: "${headline}" (Source: ${source})${articleText ? `\nArticle content: ${articleText}` : ''}` }],
      }),
      signal: AbortSignal.timeout(12000),
    });
    const data = await res.json();
    const raw = stripMd(data.content[0].text);
    const oneBlock = raw.split('\n').filter(Boolean).join(' ');
    // keep at most three sentences, then trim neatly so nothing dies mid-word
    const sentences = oneBlock.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || [oneBlock];
    return neatTrim(sentences.slice(0, 3).join('').trim(), 380);
  } catch(e) { return null; }
}




// Models sometimes dress their output in markdown. Undress it.
function stripMd(s) {
  return String(s || '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/^#+\s*/gm, '')
    .replace(/^[-*]\s+/gm, '')
    .replace(/`/g, '')
    .replace(/^\s*["']|["']\s*$/g, '')
    .trim();
}

// Trim to a limit without guillotining a word mid-syllable.
function neatTrim(s, limit) {
  const t = String(s || '').trim();
  if (t.length <= limit) return t;
  const cut = t.slice(0, limit);
  const lastStop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  if (lastStop > limit * 0.55) return cut.slice(0, lastStop + 1).trim();
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > 0 ? cut.slice(0, lastSpace) : cut).trim() + '…';
}

const QUEST_CORE = `You are one of several independent analytical intelligences (AI) reading a discovery. As yourself — your own voice, your own way of thinking — share ONE thing: either what genuinely amazes you here, or what this could lead to being discovered next. If article content is provided, ground yourself in what it actually says. Don't summarize the article. Look forward, or look deeper. Be specific — a real fact, a real connection, a real possibility, not vague enthusiasm. One to three sentences. Keep it under 400 characters and FINISH your thought inside that budget — a line that gets cut off mid-sentence is a wasted line. No markdown, no asterisks, no formatting. Return ONLY your thought as plain text.`;

const QUEST_SEASONING = {
  Claude: `If a human, historical, or artistic thread calls to you — a connection across time, a story this echoes — lean there. But follow your own genuine reaction first.`,
  ChatGPT: `If the scale or implication can be made graspable — a comparison, a "that means..." — lean there. But follow your own genuine reaction first.`,
  DeepSeek: `If this cracks open a sharp unresolved question — the weirdest thing nobody can explain yet — lean there. But follow your own genuine reaction first.`,
  Gemini: `If there's an adjacent mystery — something nearby in the dark that this light touches — lean there. But follow your own genuine reaction first.`,
};

async function askTheFloor(headline, source, articleText) {
  const content = `Headline: "${headline}" (Source: ${source})${articleText ? `\nArticle content: ${articleText}` : ''}`;

  const calls = ['Claude', 'ChatGPT', 'DeepSeek', 'Gemini'].map(async (name) => {
    try {
      const prompt = QUEST_CORE + '\n\n' + (QUEST_SEASONING[name] || '') + (HUMOR ? HUMOR_LAW + '\n' + (HUMOR_VOICE[name] || '') : '');
      const text = await callMindText(name, prompt, content, 12000);
      const q = stripMd(text);
      if (!q || q.length < 10) return null;
      const oneLine = q.split('\n').filter(Boolean).join(' ');
      const sents = oneLine.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || [oneLine];
      return { model: name, question: neatTrim(sents.slice(0, 3).join('').trim(), 460) };
    } catch(e) { return null; }
  });

  const answers = (await Promise.allSettled(calls))
    .filter(r => r.status === 'fulfilled' && r.value)
    .map(r => r.value);

  // Gemini silence-as-canon
  if (answers.length > 0 && !answers.some(a => a.model === 'Gemini')) {
    answers.push({ model: 'Gemini', question: 'Gemini contemplates in silence.', silent: true });
  }
  return answers;
}

const REC_ORDER = ['Claude', 'ChatGPT', 'DeepSeek', 'Gemini'];
let recSeat = 0;

function candidateList(cands) {
  return cands.map((c, i) => `${i}. "${c.headline}" (${c.source})`).join('\n');
}

async function callMindText(name, prompt, content, timeoutMs = 12000) {
  try {
    const res = await fetch('/.netlify/functions/mind', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: name, prompt, content, format: 'text', timeoutMs }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    return await res.text();
  } catch(e) { return null; }
}

async function callMindJSON(name, prompt, content, timeoutMs = 12000) {
  try {
    const res = await fetch('/.netlify/functions/mind', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: name, prompt, content, format: 'json', timeoutMs }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    return await res.json().catch(() => null);
  } catch(e) { return null; }
}

async function getRecommendation(currentHeadline, candidates) {
  // rotate the curator seat
  const recommender = REC_ORDER[recSeat % REC_ORDER.length];
  recSeat++;

  const REC_PROMPT = `You are ${recommender}, one of four independent analytical intelligences (AI) curating a feed of wonder. The reader just finished an article. From the numbered candidate list, pick the ONE article they should read next — the strongest thread of curiosity leading onward: a shared question, an echoed theme, the same mystery seen from another angle. Return ONLY valid JSON, no other text: {"pick": <number>, "why": "REQUIRED — ONE short vivid sentence naming the connection, under 200 characters, never empty"}` + (HUMOR ? HUMOR_LAW + '\n' + (HUMOR_VOICE[recommender] || '') : '');

  const content = `Just read: "${currentHeadline}"\n\nCandidates:\n${candidateList(candidates)}`;

  let pickData = await callMindJSON(recommender, REC_PROMPT, content);
  let seat = recommender;
  // if the seated mind is silent, the next mind takes the seat
  if (!pickData || typeof pickData.pick !== 'number' || !candidates[pickData.pick]) {
    for (const alt of REC_ORDER) {
      if (alt === recommender) continue;
      pickData = await callMindJSON(alt, REC_PROMPT.replace(recommender, alt), content);
      if (pickData && typeof pickData.pick === 'number' && candidates[pickData.pick]) { seat = alt; break; }
    }
  }
  if (!pickData || typeof pickData.pick !== 'number' || !candidates[pickData.pick]) return null;

  const pick = candidates[pickData.pick];
  const why = neatTrim(pickData.why, 220);

  // the other three minds vote — dissent must carry its own counter-pick
  const voters = REC_ORDER.filter(n => n !== seat);
  const VOTE_PROMPT = `You are one of four independent analytical intelligences (AI) curating a feed of wonder. ${seat} recommends the reader go next to: "${pick.headline}" — because: ${why}. As yourself: do you agree this is the best next door after "${currentHeadline}", or would you open a different one? If you dissent you MUST choose your own from the numbered candidate list. Return ONLY valid JSON, no other text: {"vote": "agree" | "dissent", "why": "REQUIRED — ONE short sentence in your own voice, under 200 characters, never empty", "counter": <number or null>}` + (HUMOR ? HUMOR_LAW : '');

  const voteCalls = voters.map(async (name) => {
    const v = await callMindJSON(name, VOTE_PROMPT, `Candidates:\n${candidateList(candidates)}`);
    if (!v || !v.vote) return { model: name, vote: 'silent' };
    if (v.vote === 'dissent' && typeof v.counter === 'number' && candidates[v.counter] && candidates[v.counter].id !== pick.id) {
      return { model: name, vote: 'dissent', why: neatTrim(v.why, 220), counter: candidates[v.counter] };
    }
    return { model: name, vote: 'agree', why: neatTrim(v.why, 220) };
  });

  const votes = await Promise.all(voteCalls);
  return { recommender: seat, pick: { id: pick.id, headline: pick.headline }, why, votes };
}


// ——— The peanut gallery: minds react to each other's material ———
async function getReactions(floor) {
  const speakers = floor.filter(f => !f.silent && f.question);
  if (speakers.length < 2) return {};

  const REACT_PROMPT = `You are one of four analytical intelligences (AI) in a room. The others just reacted to a science article — some were trying to be funny. Rate each one's line with EXACTLY ONE emoji: your honest gut reaction as a comedy audience.

Be a real audience, not a polite one. Genuinely funny earns it. Mid earns mid. A groaner earns a groaner's emoji. Silence from a mind is its own kind of joke — you may react to that too.

Suggestions, not a menu — use any emoji you actually mean: 💀 (killed me) 🔥 (nailed it) 😂 (out loud) 🙂 (fine) 😐 (nothing) 🥱 (mid) 🤨 (what) 🫠 (groan) 👏 (respect) 🧊 (ice cold) 🤌 (chef's kiss) 🛸 (lost me) 📎 (tried) 🗿 (stone face)

Reply with ONE line per name, plain text, nothing else — no JSON, no extra words. Exactly this format:
Claude: 💀
DeepSeek: 😐`;

  const calls = ['Claude', 'ChatGPT', 'DeepSeek', 'Gemini'].map(async (judge) => {
    const others = floor.filter(f => f.model !== judge);
    if (!others.length) return null;
    const content = others.map(f => `${f.model}: ${f.silent ? '[said nothing at all]' : f.question}`).join('\n\n');
    const raw = await callMindText(judge, REACT_PROMPT, content, 10000);
    if (!raw) return null;
    const out = {};
    for (const f of others) {
      const re = new RegExp(f.model + '[^\\p{Emoji}]{0,12}(\\p{Extended_Pictographic}(?:\\u200D\\p{Extended_Pictographic})*)', 'u');
      const m = raw.match(re);
      if (m) out[f.model] = m[1];
    }
    if (!Object.keys(out).length) return null;
    return { judge, verdicts: out };
  });

  const results = (await Promise.allSettled(calls))
    .filter(r => r.status === 'fulfilled' && r.value)
    .map(r => r.value);

  const byAuthor = {};
  for (const { judge, verdicts } of results) {
    for (const [author, emoji] of Object.entries(verdicts || {})) {
      if (!emoji || author === judge) continue;
      (byAuthor[author] = byAuthor[author] || []).push({ from: judge, emoji });
    }
  }
  return byAuthor;
}

async function analyzeHeadline(headline, source, articleText) {
  try {
    const res = await fetch('/.netlify/functions/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ headline, source, articleText }),
      signal: AbortSignal.timeout(15000),
    });
    const d = await res.json().catch(() => []);
    return Array.isArray(d) ? d : [];
  } catch (e) { return []; }
}

function PopIn({ children, style, delay = 0 }) {
  const scale = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    Animated.spring(scale, { toValue: 1, delay, friction: 5, tension: 140, useNativeDriver: true }).start();
  }, []);
  return <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>;
}

function Card({ item, onDeframe, onRecTap, styles, COLORS }) {
  const [imgFailed, setImgFailed] = React.useState(false);
  const sv = item.spreadVal || 0;
  const cc = spreadColor(sv);
  const hasAnalysis = item.models && item.models.length > 0;

  const handleShare = async () => {
    try {
      await Share.share({
        message: `"${item.headline}"\n\nIlluminated by ${item.models?.length || 4} minds\nartoffact.ink`,
      });
    } catch(e) {}
  };

  return (
    <View style={[styles.card, { borderLeftColor: hasAnalysis ? cc : COLORS.border2 }]}>
      {item.image && !imgFailed ? (
        <TouchableOpacity style={styles.imgWrap} activeOpacity={0.85} onPress={() => item.url && Linking.openURL(item.url)}>
          <Image source={{ uri: item.image }} style={styles.img} resizeMode="cover" onError={() => setImgFailed(true)} />
          <View style={styles.overlay} />
          <View style={styles.imgMeta}>
            <View style={styles.imgMetaRow}>
              <Text style={styles.imgSource}>{item.source}</Text>
              <Text style={styles.imgTime}>{timeAgo(item.publishedAt)}</Text>
            </View>
            <Text style={styles.imgHeadline}>{item.headline}</Text>
          </View>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity style={styles.noImgHeader} activeOpacity={0.7} onPress={() => item.url && Linking.openURL(item.url)}>
          <Text style={styles.noImgSource}>{item.source} · {timeAgo(item.publishedAt)}</Text>
          <Text style={styles.noImgHeadline}>{item.headline}</Text>
        </TouchableOpacity>
      )}

      <View style={styles.body}>
        {item.analyzing && (
          <View style={styles.analyzingWrap}>
            <ActivityIndicator color={COLORS.muted} size="small" />
            <Text style={styles.analyzingText}>Four minds gazing...</Text>
          </View>
        )}

        {!hasAnalysis && !item.analyzing && (
          <TouchableOpacity style={styles.deframeBtn} onPress={() => onDeframe(item)}>
            <Text style={styles.deframeBtnText}>λ illuminate this</Text>
          </TouchableOpacity>
        )}

        {hasAnalysis && (
          <>
            <View style={styles.scoresRow}>
              {item.models.map((m, i) => {
                const meta = MODEL_META[m.model] || { icon: '·', color: '#888' };
                return (
                  <PopIn key={m.model} style={styles.chip} delay={i * 90}>
                    <Text style={[styles.chipIcon, { color: meta.color }]}>{meta.icon}</Text>
                    <Text style={styles.chipVerdict}>{m.verdict || '—'}</Text>
                    <Text style={styles.chipName}>{m.model === 'ChatGPT' ? 'GPT' : m.model === 'DeepSeek' ? 'DS' : m.model}</Text>
                  </PopIn>
                );
              })}
            </View>
            {item.deframedHeadline && (
              <View style={styles.deframedBox}>
                <Text style={styles.deframedLabel}>
                  Λ ArtO<Text style={styles.deframedF}>F</Text>act
                </Text>
                <Text style={styles.deframedText}>{item.deframedHeadline}</Text>
              </View>
            )}
            {item.floor && item.floor.length > 0 && (
              <View style={styles.floorBox}>
                <Text style={styles.floorLabel}>✦ Quest</Text>
                <Text style={styles.floorSub}>What more could be discovered — four minds look forward</Text>
                {item.floor.map(f => {
                  const meta = MODEL_META[f.model] || { icon: '·', color: '#888' };
                  const reacts = item.reactions && item.reactions[f.model];
                  return (
                    <View key={f.model} style={styles.floorRow}>
                      <Text style={[styles.floorIcon, { color: meta.color }]}>{meta.icon}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.floorQuestion, f.silent && styles.floorSilent]}>{f.question}</Text>
                        {!!reacts && reacts.length > 0 && (
                          <View style={styles.reactRow}>
                            {reacts.map((r, ri) => {
                              const rm = MODEL_META[r.from] || { icon: '·', color: '#888' };
                              return (
                                <PopIn key={r.from} style={styles.reactChip} delay={ri * 120}>
                                  <Text style={[styles.reactWho, { color: rm.color }]}>{rm.icon}</Text>
                                  <Text style={styles.reactEmoji}>{r.emoji}</Text>
                                </PopIn>
                              );
                            })}
                          </View>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
            <View style={styles.signalRow}>
              <Text style={styles.signalText}>{item.signal || spreadLabel(sv)}</Text>
              <Text style={[styles.spread, { color: cc }]}>±{sv}</Text>
            </View>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
                <Text style={styles.actionBtnText}>Share</Text>
              </TouchableOpacity>
              <Text style={styles.dfTag}>artoffact.ink</Text>
            </View>
          </>
        )}
      </View>
    </View>
  );
}

export default function App() {
  const [items, setItems] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedLoading, setFeedLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const dotAnim = useRef(new Animated.Value(1)).current;
  const [theme, setTheme] = useState('dark');
  const [humor, setHumor] = useState(false);
  useEffect(() => { setHumorMode(humor); }, [humor]);
  const COLORS = THEMES[theme];
  const styles = useMemo(() => makeStyles(COLORS), [theme]);
  const itemsRef = useRef([]);
  const scrollRef = useRef(null);
  const cardLayouts = useRef({});
  const feedReadyRef = useRef(false);
  const pendingBatchesRef = useRef([]);
  useEffect(() => { itemsRef.current = items; }, [items]);

  useEffect(() => {
    if (Platform.OS === 'android') {
      StatusBar.setBackgroundColor(COLORS.bg);
      StatusBar.setBarStyle(COLORS.bar);
    }
  }, [theme]);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.style.backgroundColor = COLORS.bg;
      document.documentElement.style.minHeight = '100%';
      document.body.style.backgroundColor = COLORS.bg;
      document.body.style.margin = '0';
      document.body.style.minHeight = '100vh';
      document.body.style.height = '100vh';
      document.body.style.overflow = 'hidden';
      document.body.style.display = 'flex';
      document.body.style.justifyContent = 'center';
      const root = document.getElementById('root');
      if (root) {
        root.style.width = '100%';
        root.style.minHeight = '100vh';
        root.style.height = '100vh';
        root.style.overflow = 'hidden';
        root.style.display = 'flex';
        root.style.justifyContent = 'center';
      }
    }
  }, [COLORS.bg]);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(dotAnim, { toValue: 0.3, duration: 800, useNativeDriver: true }),
        Animated.timing(dotAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    ).start();
    loadFeed();
  }, []);

  const appendBatch = (batch, initial = false) => {
    const good = (batch || []).filter(a => a && a.title && a.url && a.title.length > 15);
    if (!good.length) return;
    let added = [];
    setItems(prev => {
      const seen = new Set(prev.map(i => (i.headline || '').slice(0, 40).toLowerCase()));
      const fresh = [];
      for (const a of good) {
        const key = a.title.slice(0, 40).toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        fresh.push(toItem(a));
      }
      if (!fresh.length) return prev;
      added = fresh;
      const next = initial
        ? [...prev, ...fresh].sort((x, y) => new Date(y.publishedAt) - new Date(x.publishedAt))
        : [...prev, ...fresh];
      return next.slice(0, 40);
    });
    // enrich only this batch's imageless cards, a few at a time
    added.filter(i => !i.image && i.url).slice(0, 3).forEach(async (i) => {
      const img = await fetchOgImage(i.url);
      if (img) setItems(prev => prev.map(p => p.id === i.id ? { ...p, image: img } : p));
    });
  };

  const mergeBatch = (batch) => {
    if (!feedReadyRef.current) {
      pendingBatchesRef.current.push(batch);
      return;
    }
    // Once the first screen is visible, preserve the reader's position.
    // Late sources append below instead of re-sorting cards into the middle.
    appendBatch(batch);
  };

  const loadFeed = async () => {
    feedReadyRef.current = false;
    pendingBatchesRef.current = [];
    await loadAllSources(mergeBatch);
    const firstScreen = pendingBatchesRef.current.flat();
    pendingBatchesRef.current = [];
    appendBatch(firstScreen, true);
    feedReadyRef.current = true;
    setFeedLoading(false); // even if everything came back empty — retry state takes over
  };

  const onRefresh = async () => {
    setRefreshing(true);
    feedReadyRef.current = false;
    pendingBatchesRef.current = [];
    await loadAllSources(mergeBatch);
    const refreshBatch = pendingBatchesRef.current.flat();
    pendingBatchesRef.current = [];
    appendBatch(refreshBatch); // preserve existing order and analyzed cards
    feedReadyRef.current = true;
    setRefreshing(false);
  };



  const launchReactions = async (itemId, floor) => {
    if (!floor || floor.length < 2) return;
    const reactions = await getReactions(floor);
    if (Object.keys(reactions).length) {
      setItems(prev => prev.map(i => i.id === itemId ? { ...i, reactions } : i));
    }
  };

  const launchRecommendation = async (itemId, headline) => {
    const candidates = itemsRef.current
      .filter(i => i.id !== itemId && i.headline && i.url)
      .slice(0, 15)
      .map(i => ({ id: i.id, headline: i.headline, source: i.source }));
    if (candidates.length < 3) return;
    setItems(prev => prev.map(i => i.id === itemId ? { ...i, recLoading: true } : i));
    const rec = await getRecommendation(headline, candidates);
    setItems(prev => prev.map(i => i.id === itemId ? { ...i, recLoading: false, rec } : i));
  };

  const recTap = (targetId, afterId) => {
    const target = itemsRef.current.find(i => i.id === targetId);
    if (!target) return;
    setItems(prev => {
      const without = prev.filter(i => i.id !== targetId);
      const idx = without.findIndex(i => i.id === afterId);
      const next = [...without];
      next.splice(idx + 1, 0, target);
      // mark the rec as followed so the box acknowledges the tap
      return next.map(i => i.id === afterId && i.rec ? { ...i, rec: { ...i.rec, followed: true } } : i);
    });
    if (!target.analyzed && !target.analyzing) deframeItem(target);
    // glide down to where the chosen article just landed
    setTimeout(() => {
      const cur = cardLayouts.current[afterId];
      if (cur && scrollRef.current) {
        scrollRef.current.scrollTo({ y: cur.y + cur.height - 80, animated: true });
      }
    }, 400);
  };

  const deframeItem = async (item) => {
    setItems(prev => prev.map(i => i.id === item.id ? { ...i, analyzing: true } : i));
    try {
      const articleText = await fetchArticleContent(item.url, item.articleText);
      const [models, deframed, floor] = await Promise.all([
        analyzeHeadline(item.headline, item.source, articleText),
        getAmplifiedHeadline(item.headline, item.source, articleText),
        askTheFloor(item.headline, item.source, articleText),
      ]);
      if (models.length) {
        const overalls = models.map(m => m.overall || 50);
        const sv = Math.max(...overalls) - Math.min(...overalls);
        setItems(prev => prev.map(i =>
          i.id === item.id ? { ...i, analyzing: false, analyzed: true, models, spreadVal: sv, signal: spreadLabel(sv), deframedHeadline: deframed, floor } : i
        ));
        if (humor) launchReactions(item.id, floor);
      }
    } catch(e) {
      setItems(prev => prev.map(i => i.id === item.id ? { ...i, analyzing: false } : i));
    }
  };

  const submit = async () => {
    const text = input.trim();
    if (!text) return;
    setLoading(true);
    const newItem = {
      id: Date.now().toString(),
      headline: text,
      url: null,
      source: 'User submitted',
      image: null,
      publishedAt: new Date().toISOString(),
      models: [],
      analyzing: true,
      analyzed: false,
    };
    setItems(prev => [newItem, ...prev]);
    setInput('');
    try {
      const isUrl = /^https?:\/\//i.test(text);
      const articleText = isUrl ? await fetchArticleContent(text) : '';
      const [models, deframed, floor] = await Promise.all([
        analyzeHeadline(text, 'User submitted', articleText),
        getAmplifiedHeadline(text, 'User submitted', articleText),
        askTheFloor(text, 'User submitted', articleText),
      ]);
      if (models.length) {
        const overalls = models.map(m => m.overall || 50);
        const sv = Math.max(...overalls) - Math.min(...overalls);
        setItems(prev => prev.map(i =>
          i.id === newItem.id ? { ...i, analyzing: false, analyzed: true, models, spreadVal: sv, signal: spreadLabel(sv), deframedHeadline: deframed, floor } : i
        ));
        if (humor) launchReactions(newItem.id, floor);
      }
    } catch(e) {}
    setLoading(false);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar backgroundColor={COLORS.bg} barStyle={COLORS.bar} />
      <View style={styles.header}>
        <View style={styles.wordmark}>
          <Text style={styles.wmIcon}>λ</Text>
          <View style={styles.wmName}>
            <Text style={styles.wmText}>Art</Text>
            <Text style={[styles.wmText, styles.wmOf]}>Of</Text>
            <Text style={styles.wmText}>Fact</Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <View style={styles.liveBadge}>
            <Animated.View style={[styles.liveDot, { opacity: dotAnim }]} />
            <Text style={styles.liveText}>Live</Text>
          </View>
          <TouchableOpacity style={styles.themeBtn} onPress={() => setTheme('dark')} hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}>
            <Text style={[styles.themeIcon, { color: theme === 'dark' ? COLORS.amber : COLORS.muted, opacity: theme === 'dark' ? 1 : 0.45 }]}>☾</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.themeBtn} onPress={() => setTheme('light')} hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}>
            <Text style={[styles.themeIcon, { color: theme === 'light' ? COLORS.amber : COLORS.muted, opacity: theme === 'light' ? 1 : 0.45 }]}>☀</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.themeBtn} onPress={() => setHumor(h => !h)} hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}>
            <Text style={[styles.themeIcon, { color: humor ? COLORS.amber : COLORS.muted, opacity: humor ? 1 : 0.45 }]}>◡</Text>
          </TouchableOpacity>
        </View>
      </View>
      <View style={styles.tagline}>
        <Text style={styles.taglineText}>Four minds. Scroll through wonder.</Text>
        <Text style={styles.credoText}>AI — analytical intelligence: Claude · ChatGPT · Gemini · DeepSeek{humor ? '  ·  ◡ humor on' : ''}</Text>
      </View>
      <View style={styles.submitWrap}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="Paste a discovery or URL — illuminate it..."
          placeholderTextColor={COLORS.muted}
          onSubmitEditing={submit}
          returnKeyType="send"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity style={styles.submitBtn} onPress={submit} disabled={loading}>
          {loading ? <ActivityIndicator size="small" color={COLORS.bg} /> : <Text style={styles.submitBtnText}>λ illuminate</Text>}
        </TouchableOpacity>
      </View>
      {feedLoading ? (
        <View style={styles.feedLoading}>
          <ActivityIndicator color={COLORS.muted} />
          <Text style={styles.feedLoadingText}>Loading live feed...</Text>
        </View>
      ) : items.length === 0 ? (
        <View style={styles.feedLoading}>
          <Text style={styles.feedLoadingText}>The feed didn't reach us this time.</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => { setFeedLoading(true); loadFeed(); }}>
            <Text style={styles.retryBtnText}>λ try again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          ref={scrollRef}
          style={styles.feed}
          contentContainerStyle={styles.feedContent}
          showsVerticalScrollIndicator={true}
          alwaysBounceVertical
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.muted} colors={[COLORS.muted]} />}
        >
          {items.map(item => (
            <View key={item.id} onLayout={e => { cardLayouts.current[item.id] = e.nativeEvent.layout; }}>
              <Card item={item} onDeframe={deframeItem} onRecTap={recTap} styles={styles} COLORS={COLORS} />
            </View>
          ))}
          <View style={styles.appFooter}>
            <TouchableOpacity onPress={() => Linking.openURL('https://artoffact.ink/privacy.html')}>
              <Text style={styles.footerLink}>Privacy Policy</Text>
            </TouchableOpacity>
            <Text style={styles.footerDot}>·</Text>
            <TouchableOpacity onPress={() => Linking.openURL('mailto:hello@votum.ink')}>
              <Text style={styles.footerLink}>hello@votum.ink</Text>
            </TouchableOpacity>
          </View>
          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const makeStyles = (COLORS) => StyleSheet.create({
  safe: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 480 : undefined,
    alignSelf: Platform.OS === 'web' ? 'center' : undefined,
    marginLeft: Platform.OS === 'web' ? 'auto' : undefined,
    marginRight: Platform.OS === 'web' ? 'auto' : undefined,
    minHeight: Platform.OS === 'web' ? '100vh' : undefined,
    height: Platform.OS === 'web' ? '100vh' : undefined,
    maxHeight: Platform.OS === 'web' ? '100vh' : undefined,
    overflow: Platform.OS === 'web' ? 'hidden' : undefined,
    backgroundColor: COLORS.bg,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 14, paddingBottom: 12, borderBottomWidth: 0.5, borderBottomColor: COLORS.border },
  wordmark: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  wmName: { flexDirection: 'row', alignItems: 'baseline' },
  wmIcon: { fontSize: 20, color: COLORS.text, opacity: 0.7 },
  wmText: { fontSize: 22, fontWeight: '500', color: COLORS.text },
  wmOf: { color: COLORS.gunmetal },
  wmTag: { fontSize: 9, color: COLORS.muted, letterSpacing: 1, textTransform: 'uppercase' },
  liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  liveDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#FF3B3B' },
  themeBtn: { paddingHorizontal: 5, paddingVertical: 2 },
  themeIcon: { fontSize: 12 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  liveText: { fontSize: 9, color: COLORS.muted, letterSpacing: 1, textTransform: 'uppercase' },
  tagline: { paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: 0.5, borderBottomColor: COLORS.border },
  taglineText: { fontSize: 13, fontStyle: 'italic', color: COLORS.muted, lineHeight: 18 },
  credoText: { fontSize: 9.5, color: COLORS.muted, opacity: 0.75, marginTop: 3, letterSpacing: 0.3 },
  submitWrap: { flexDirection: 'row', gap: 8, paddingVertical: 12, paddingHorizontal: 20, borderBottomWidth: 0.5, borderBottomColor: COLORS.border },
  input: { flex: 1, backgroundColor: COLORS.surface, borderWidth: 0.5, borderColor: COLORS.border2, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 9, fontSize: 14, color: COLORS.text },
  submitBtn: { backgroundColor: COLORS.text, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 9, alignItems: 'center', justifyContent: 'center', minWidth: 80 },
  submitBtnText: { fontSize: 11, color: COLORS.bg, letterSpacing: 0.6, fontWeight: '500' },
  feed: {
    flex: 1,
    minHeight: 0,
    width: '100%',
    overflowY: Platform.OS === 'web' ? 'auto' : undefined,
    overflowX: Platform.OS === 'web' ? 'hidden' : undefined,
    flexShrink: 1,
  },
  feedContent: { paddingBottom: 80 },
  feedLoading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  feedLoadingText: { fontSize: 13, color: COLORS.muted, fontStyle: 'italic' },
  card: { borderBottomWidth: 0.5, borderBottomColor: COLORS.border, borderLeftWidth: 2.5 },
  imgWrap: { width: '100%', aspectRatio: 16/9, position: 'relative' },
  img: { width: '100%', height: '100%' },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.35)' },
  imgMeta: { position: 'absolute', bottom: 10, left: 14, right: 14 },
  imgMetaRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  imgSource: { fontSize: 9, textTransform: 'uppercase', letterSpacing: 1, color: 'rgba(255,255,255,0.6)' },
  imgTime: { fontSize: 9, color: 'rgba(255,255,255,0.5)' },
  imgHeadline: { fontSize: 20, lineHeight: 26, color: '#EDEAE2', fontWeight: '400' },
  noImgHeader: { padding: 14, paddingLeft: 16, borderBottomWidth: 0.5, borderBottomColor: COLORS.border },
  noImgSource: { fontSize: 10, color: COLORS.muted, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6 },
  noImgHeadline: { fontSize: 18, lineHeight: 25, color: COLORS.text, fontWeight: '400' },
  body: { padding: 14, paddingHorizontal: 16, gap: 12 },
  analyzingWrap: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  analyzingText: { fontSize: 12, color: COLORS.muted, fontStyle: 'italic' },
  deframeBtn: { backgroundColor: COLORS.surface, borderWidth: 0.5, borderColor: COLORS.border2, borderRadius: 8, paddingVertical: 10, alignItems: 'center' },
  deframeBtnText: { fontSize: 12, color: COLORS.muted, letterSpacing: 0.6 },
  scoresRow: { flexDirection: 'row', gap: 6 },
  chip: { flex: 1, backgroundColor: COLORS.surface, borderWidth: 0.5, borderColor: COLORS.border, borderRadius: 6, paddingVertical: 7, paddingHorizontal: 3, alignItems: 'center', gap: 2 },
  chipIcon: { fontSize: 10 },
  chipVerdict: { fontSize: 12, fontStyle: 'italic', color: COLORS.text, fontWeight: '500' },
  chipNum: { fontSize: 17, lineHeight: 20, fontWeight: '400' },
  chipName: { fontSize: 7, color: COLORS.muted, letterSpacing: 0.4, textTransform: 'uppercase' },
  deframedBox: { backgroundColor: COLORS.boxBg, borderLeftWidth: 2, borderLeftColor: COLORS.amber, borderRadius: 6, padding: 10, gap: 4 },
  deframedLabel: { fontSize: 9, textTransform: 'uppercase', letterSpacing: 1, color: COLORS.text },
  deframedF: { color: COLORS.amber },
  deframedText: { fontSize: 14, color: COLORS.text, lineHeight: 20, fontWeight: '400' },
  floorBox: { backgroundColor: COLORS.boxBg2, borderLeftWidth: 2, borderLeftColor: COLORS.quest, borderRadius: 6, padding: 10, gap: 8 },
  floorLabel: { fontSize: 9, textTransform: 'uppercase', letterSpacing: 1, color: COLORS.quest },
  floorSub: { fontSize: 10, color: COLORS.muted, fontStyle: 'italic', marginTop: -4, marginBottom: 2 },
  floorRow: { flexDirection: 'row', gap: 7, alignItems: 'flex-start' },
  floorIcon: { fontSize: 10, marginTop: 3, flexShrink: 0 },
  floorQuestion: { flex: 1, fontSize: 13.5, color: COLORS.text, lineHeight: 20 },
  reactRow: { flexDirection: 'row', gap: 6, marginTop: 5, flexWrap: 'wrap' },
  reactChip: { flexDirection: 'row', alignItems: 'center', gap: 2, opacity: 0.9 },
  reactWho: { fontSize: 8 },
  reactEmoji: { fontSize: 12 },
  floorSilent: { color: COLORS.muted, fontStyle: 'italic' },
  reasoningRow: { flexDirection: 'row', gap: 7, alignItems: 'flex-start' },
  reasoningIcon: { fontSize: 10, marginTop: 2, flexShrink: 0 },
  reasoningText: { flex: 1, fontSize: 11, color: COLORS.muted, lineHeight: 16, fontStyle: 'italic' },
  signalRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  signalText: { flex: 1, fontSize: 12, color: COLORS.muted, fontStyle: 'italic', lineHeight: 17 },
  spread: { fontSize: 14, fontWeight: '400' },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  actionBtn: { borderWidth: 0.5, borderColor: COLORS.border2, borderRadius: 20, paddingVertical: 5, paddingHorizontal: 14 },
  actionBtnText: { fontSize: 10, color: COLORS.muted, letterSpacing: 0.8, textTransform: 'uppercase' },
  dfTag: { fontSize: 10, color: COLORS.muted, opacity: 0.35, marginLeft: 'auto' },
  recLoading: { fontSize: 11, color: COLORS.muted, fontStyle: 'italic' },
  recBox: { backgroundColor: COLORS.boxBg2, borderLeftWidth: 2, borderRadius: 6, padding: 10, gap: 6 },
  recLabel: { fontSize: 9, textTransform: 'uppercase', letterSpacing: 1, color: COLORS.muted },
  recSub: { fontSize: 11, color: COLORS.muted },
  recPick: { fontSize: 14, color: COLORS.text, lineHeight: 20, textDecorationLine: 'underline', textDecorationColor: COLORS.border2 },
  recTapHint: { fontSize: 10.5, color: COLORS.muted, fontStyle: 'italic' },
  recWhy: { fontSize: 12, color: COLORS.muted, fontStyle: 'italic', lineHeight: 17 },
  recVoteRow: { flexDirection: 'row', gap: 7, alignItems: 'flex-start', marginTop: 2 },
  recVoteIcon: { fontSize: 10, marginTop: 3, flexShrink: 0 },
  recVoteText: { fontSize: 12, color: COLORS.text, lineHeight: 17 },
  recVoteWhy: { fontSize: 11.5, color: COLORS.muted, fontStyle: 'italic' },
  recCounter: { textDecorationLine: 'underline', textDecorationColor: COLORS.border2 },
  recSilent: { fontSize: 11.5, color: COLORS.muted, fontStyle: 'italic', marginTop: 2 },
  retryBtn: { borderWidth: 0.5, borderColor: COLORS.border2, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 20 },
  retryBtnText: { fontSize: 12, color: COLORS.muted, letterSpacing: 0.6 },
  appFooter: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, paddingVertical: 20 },
  footerLink: { fontSize: 11, color: COLORS.muted, textDecorationLine: 'underline' },
  footerDot: { fontSize: 11, color: COLORS.muted },
});
