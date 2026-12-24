// Opt-in early playback for Kuih rojak. Keep short or ambiguous inputs intact.
export function firstBoundary(text) {
  const s = String(text);
  if (s.length < 50 || /https?:\/\/|www\.|@/i.test(s)) return [s];
  const cuts = /[!?。！？]+(?:\s+|(?=[\u3400-\u9fff]))|\.\s+/gu;
  for (const m of s.matchAll(cuts)) {
    const end = m.index + m[0].length;
    const lead = s.slice(0, end).trimEnd();
    if (end > 90 || s.length - end < 12) break;
    if (lead.length < 12 || !/\p{L}/u.test(lead)) continue;
    if (lead.endsWith('.') && /(?:\b(?:mr|mrs|ms|dr|prof|no|jr|sr|sgt|st|encik|pn|en|bt|jln|etc|[a-z])|\d|\.)\.$/i.test(lead)) continue;
    return [lead, s.slice(end)];
  }
  return [s];
}

export async function* earlyStream(tts, text, options = {}) {
  const parts = tts.size === 'fast' && tts.voice === 'yeeling' ? firstBoundary(text) : [text];
  let emitted = false;
  for (const part of parts) {
    let first = true;
    for await (const pcm of tts.stream(part, options)) {
      if (first && emitted) {
        const gap = Math.round((options.pause ?? 0.12) * tts.sampleRate);
        if (gap > 0) yield new Float32Array(gap);
      }
      first = false;
      emitted = true;
      yield pcm;
    }
  }
}
