// English number/money/time normaliser. Port of vendor/en_norm.py.
const EN_ONES = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
const EN_TENS = ['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
const EN_ORD_ONES = ['zeroth','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth','thirteenth','fourteenth','fifteenth','sixteenth','seventeenth','eighteenth','nineteenth'];
const EN_MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const EN_MONTH_RE = '(?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)';
const EN_MONTH_ABBR = { jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,sept:9,oct:10,nov:11,dec:12 };

export function stripAccents(text) {
  return text.normalize('NFD').replace(/\p{Mn}/gu, '').normalize('NFC');
}
export function enCardinal(n) {
  n = Math.trunc(n);
  if (n < 20) return EN_ONES[n];
  if (n < 100) { const t = Math.floor(n / 10), r = n % 10; return EN_TENS[t] + (r ? ' ' + EN_ONES[r] : ''); }
  if (n < 1000) { const h = Math.floor(n / 100), r = n % 100; return EN_ONES[h] + ' hundred' + (r ? ' and ' + enCardinal(r) : ''); }
  for (const [size, word] of [[1e6, 'million'], [1e3, 'thousand']]) {
    if (n >= size) { const q = Math.floor(n / size), r = n % size; return enCardinal(q) + ' ' + word + (r ? ' ' + enCardinal(r) : ''); }
  }
  return String(n);
}
export function enOrdinal(n) {
  n = Math.trunc(n);
  if (n < 20) return EN_ORD_ONES[n];
  if (n < 100) { const t = Math.floor(n / 10), r = n % 10; return r === 0 ? EN_TENS[t].replace('y', 'ieth') : EN_TENS[t] + ' ' + EN_ORD_ONES[r]; }
  if (n < 1000) { const h = Math.floor(n / 100), r = n % 100; return EN_ONES[h] + (r === 0 ? ' hundredth' : ' hundred and ' + enOrdinal(r)); }
  return String(n) + 'th';
}
export function enDigits(s) {
  return [...s].filter((c) => c >= '0' && c <= '9').map((c) => EN_ONES[+c]).join(' ');
}
function numWord(s) {
  s = s.replace(/,/g, '');
  if (s.includes('.')) { const i = s.indexOf('.'); return enCardinal(parseInt(s.slice(0, i) || '0', 10)) + ' point ' + enDigits(s.slice(i + 1)); }
  return enCardinal(parseInt(s, 10));
}
function money(cur, amt) {
  const unit = String(cur).toLowerCase() === 'rm' ? 'ringgit' : 'dollars';
  const sub = unit === 'ringgit' ? 'sen' : 'cents';
  const a = amt.replace(/,/g, '');
  if (a.includes('.')) {
    const i = a.indexOf('.'), w = a.slice(0, i), f = a.slice(i + 1);
    const sen = parseInt((f + '00').slice(0, 2), 10);
    return enCardinal(parseInt(w || '0', 10)) + ' ' + unit + (sen ? ' and ' + enCardinal(sen) + ' ' + sub : '');
  }
  return enCardinal(parseInt(a, 10)) + ' ' + unit;
}
const sub = (re, fn, s, ci = false) => s.replace(new RegExp(re.source, ci ? 'gi' : 'g'), (...a) => {
  const m = a.slice(0, -2);
  return String(typeof fn === 'function' ? fn(m) : fn);
});
const esc = (s) => s.replace(/([.*+?^${}()|[\]\\/])/g, '\\$1');

export function enNormalize(text) {
  const orig = String(text);
  let t = sub(/\s+/g, ' ', stripAccents(orig.replace(/’/g, "'")));
  t = sub(/\b(RM|USD|US\$)\s?(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)/i, (m) => money(m[1], m[2]), t, true);
  t = sub(/\$\s?(\d+(?:\.\d+)?)/, (m) => money('$', m[1]), t);
  t = sub(/(\d+(?:\.\d+)?)\s?%/, (m) => numWord(m[1]) + ' percent', t);
  t = sub(/\b(\d{1,2}):(\d{2})\s?(a\.m\.|p\.m\.|am|pm)?\b/i, (m) => {
    const h = parseInt(m[1], 10), mi = parseInt(m[2], 10);
    const sfx = (m[3] || '').toLowerCase().replace(/\./g, '');
    let w = enCardinal(h) + (mi ? ' ' + enCardinal(mi) : '');
    if (sfx === 'am') w += ' AM'; else if (sfx === 'pm') w += ' PM';
    return w;
  }, t, true);
  const dateOut = (d, mo, y) => {
    const month = EN_MONTHS[mo - 1];
    return 'the ' + enOrdinal(d) + ' of ' + month + (y ? ' ' + enCardinal(parseInt(y, 10)) : '');
  };
  t = sub(new RegExp('\\b(\\d{1,2})\\s+(' + EN_MONTH_RE + ')\\.?(?:\\s+(\\d{4}))?', 'i'),
    (m) => dateOut(parseInt(m[1], 10), EN_MONTH_ABBR[m[2].toLowerCase().slice(0, 3)] || EN_MONTHS.findIndex((x) => x.toLowerCase() === m[2].toLowerCase()) + 1, m[3]), t, true);
  t = sub(new RegExp('\\b(' + EN_MONTH_RE + ')\\.?\\s+(\\d{1,2})(?:\\s+(\\d{4}))?', 'i'),
    (m) => {
      const k = m[1].toLowerCase().slice(0, 3);
      const mo = EN_MONTH_ABBR[k] || EN_MONTHS.findIndex((x) => x.toLowerCase() === m[1].toLowerCase()) + 1;
      return dateOut(parseInt(m[2], 10), mo, m[3]);
    }, t, true);
  t = sub(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/, (m) => dateOut(parseInt(m[1], 10), parseInt(m[2], 10), m[3]), t);
  t = sub(/\b(\d+)(st|nd|rd|th)\b/i, (m) => enOrdinal(parseInt(m[1], 10)), t, true);
  t = sub(/\b(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\b/, (m) => numWord(m[1]) + ' to ' + numWord(m[2]), t);
  t = sub(/\b([A-Za-z])-(\d+)\b/, (m) => m[1] + ' ' + enDigits(m[2]), t);
  t = sub(/\b([A-Za-z])(\d+)\b/, (m) => m[0].length <= 4 ? m[1] + ' ' + enDigits(m[2]) : m[0], t);
  const DIGIT_CTX = '(?:code|otp|pin|number|no\\.?|account|phone|tel\\.?|unit|ref(?:erence)?|id)';
  t = sub(new RegExp('\\b(' + DIGIT_CTX + ')((?:\\s+(?!RM|USD|US\\$)[A-Za-z]+){0,3}\\s*:?\\s*)(?!RM|USD|US\\$)(\\d[\\d\\- ]*\\d|\\d)\\b(?![.,]\\d)', 'i'),
    (m) => m[1] + m[2] + enDigits(m[3].replace(/\D/g, '')), t, true);
  const UNITS_EN = [['km/h', 'kilometres per hour'], ['km', 'kilometres'], ['kg', 'kilograms'],
    ['cm', 'centimetres'], ['mm', 'millimetres'], ['ml', 'millilitres'], ['mg', 'milligrams']];
  for (const [u, w] of UNITS_EN) t = sub(new RegExp('(\\d+(?:\\.\\d+)?)\\s?' + esc(u) + '\\b', 'i'), (m) => numWord(m[1]) + ' ' + w, t, true);
  t = sub(/\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?/, (m) => {
    const s = m[0].replace(/,/g, '');
    if (s.includes('.')) return numWord(s);
    if ((s.length > 1 && s[0] === '0') || s.length >= 8) return enDigits(s);
    return enCardinal(parseInt(s, 10));
  }, t);
  const ABBR_EN = [[/\bmr\./i, 'mister'], [/\bmrs\./i, 'missus'], [/\bdr\./i, 'doctor'],
    [/\bprof\./i, 'professor'], [/\bapprox\./i, 'approximately'], [/\bno\./i, 'number'],
    [/\btel\./i, 'telephone'], [/\bapt\./i, 'apartment']];
  for (const [pat, w] of ABBR_EN) t = sub(pat, w, t, true);
  t = t.replace(/&/g, ' and ').replace(/\+/g, ' plus ').replace(/=/g, ' equals ');
  t = sub(/\s+/g, ' ', t).trim();
  t = sub(/\s+([,.!?;:…])/, '$1', t);
  if (orig.trimEnd().endsWith('.') && t && !'.!?…'.includes(t[t.length - 1])) t += '.';
  return t;
}
