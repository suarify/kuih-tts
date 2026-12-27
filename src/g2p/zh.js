// Mandarin (Chinese) G2P port of misaki.zh.ZHFrontend (version 1.1),
// adapted from PaddleSpeech's zh_frontend.py / tone_sandhi.py (Apache-2.0).
// Data in ../frontend-data/zh.json is built by scripts/build-zh-data.py from
// pypinyin (small phrase dict + char dict, no large_pinyin) and jieba dict.txt.
// No npm dependencies, Node 20+ / modern browsers (JSON import attributes).
//
// Simplifications vs Python misaki/jieba:
//  - jieba's HMM segmentation/tagging is not ported. Segmentation uses jieba's
//    maximum-probability DAG over all single-char entries, the top 55,000
//    multi-char entries of dict.txt, and polyphonic pypinyin phrases; POS tags
//    come from dict.txt (with a compact char->POS fallback from HMM emissions).
//    Words produced only by jieba's HMM (e.g. 好不好, 听不懂) can differ.
//  - ToneSandhi._split_word (jieba.cut_for_search) is approximated by searching
//    dict substrings and picking the shortest one, as in the original.
//  - Tone sandhi, erhua, pypinyin FMM and ZH_MAP conversion are otherwise
//    ported directly from the Python source.
import zhData from '../frontend-data/zh.json' with { type: 'json' };

export const ZH_MAP = {
  b: 'ㄅ', p: 'ㄆ', m: 'ㄇ', f: 'ㄈ', d: 'ㄉ', t: 'ㄊ', n: 'ㄋ', l: 'ㄌ',
  g: 'ㄍ', k: 'ㄎ', h: 'ㄏ', j: 'ㄐ', q: 'ㄑ', x: 'ㄒ', zh: 'ㄓ', ch: 'ㄔ',
  sh: 'ㄕ', r: 'ㄖ', z: 'ㄗ', c: 'ㄘ', s: 'ㄙ', a: 'ㄚ', o: 'ㄛ', e: 'ㄜ',
  ie: 'ㄝ', ai: 'ㄞ', ei: 'ㄟ', ao: 'ㄠ', ou: 'ㄡ', an: 'ㄢ', en: 'ㄣ',
  ang: 'ㄤ', eng: 'ㄥ', er: 'ㄦ', i: 'ㄧ', u: 'ㄨ', v: 'ㄩ', ii: 'ㄭ',
  iii: '十', ve: '月', ia: '压', ian: '言', iang: '阳', iao: '要', in: '阴',
  ing: '应', iong: '用', iou: '又', ong: '中', ua: '穵', uai: '外', uan: '万',
  uang: '王', uei: '为', uen: '文', ueng: '瓮', uo: '我', van: '元', vn: '云',
};
for (const p of ';:,.!?/—…"()“” 12345R') ZH_MAP[p] = p;

const UNK = '❓';
const FRONTEND_PUNC = new Set(';:,.!?—…"()“”');
const SANDHI_PUNC = new Set("、：，；。？！“”‘’':,;.?!");
const X_ENG = new Set(['x', 'eng']);
const LOGTOTAL = Math.log(60101967); // jieba.dt.total (full dict.txt)

const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-';
const SYLLS = zhData.s; // [[initial, finalTone3], ...]
const CHARS = zhData.c; // char -> 2-char syllable code
const PHRASES = zhData.p; // phrase -> concatenated 2-char syllable codes
const TAGS = zhData.k;
const CPOS = zhData.cpos;

const FREQ = new Map();
const POS = new Map();
for (const [word, freq, pi] of zhData.d) {
  FREQ.set(word, freq);
  POS.set(word, TAGS[pi]);
}
function fallbackPos(word) {
  const p = POS.get(word);
  if (p) return p;
  if (word.length === 1 && CPOS[word] !== undefined) return TAGS[CPOS[word]];
  return 'x';
}

// Prefix set for pypinyin's forward maximum matching (no_non_phrases=True).
const PREFIX = new Set();
for (const phrase of Object.keys(PHRASES)) {
  for (let i = 1; i <= phrase.length; i++) PREFIX.add(phrase.slice(0, i));
}

const decodedSylls = new Map();
function decode(code) {
  let out = decodedSylls.get(code);
  if (out) return out;
  out = [];
  for (let i = 0; i < code.length; i += 2) {
    const idx = ALPHA.indexOf(code[i]) * 64 + ALPHA.indexOf(code[i + 1]);
    out.push(SYLLS[idx]);
  }
  decodedSylls.set(code, out);
  return out;
}

// --- jieba-like maximum probability segmentation -------------------------

const HAN_BLOCK = /[\u4e00-\u9fd5A-Za-z0-9+#&\._]+/g;
const RE_NUM = /^[\.0-9]+$/;
const RE_ENG = /^[a-zA-Z0-9]+$/;

function dagFor(text) {
  const dag = [];
  const n = text.length;
  for (let k = 0; k < n; k++) {
    const hits = [];
    let i = k;
    let frag = text[k];
    while (i < n && FREQ.has(frag)) {
      if (FREQ.get(frag)) hits.push(i);
      i++;
      frag = text.slice(k, i + 1);
    }
    if (!hits.length) hits.push(k);
    dag.push(hits);
  }
  return dag;
}

function cutBlock(block) {
  const dag = dagFor(block);
  const n = block.length;
  const routeScore = new Float64Array(n + 1);
  const routeEnd = new Int32Array(n + 1);
  for (let idx = n - 1; idx >= 0; idx--) {
    let best = -Infinity;
    let bestEnd = idx;
    for (const end of dag[idx]) {
      const s = Math.log(FREQ.get(block.slice(idx, end + 1)) || 1) - LOGTOTAL + routeScore[end + 1];
      if (s > best) { best = s; bestEnd = end; }
    }
    routeScore[idx] = best;
    routeEnd[idx] = bestEnd;
  }
  const out = [];
  let buf = '';
  const flushBuf = () => {
    if (!buf) return;
    if (buf.length === 1) {
      out.push([buf, fallbackPos(buf)]);
    } else if (!FREQ.get(buf)) {
      // HMM __cut_detail fallback: English -> eng, digits -> m, other -> x.
      for (const m of buf.match(/[a-zA-Z0-9]+|[\u4e00-\u9fd5]|[^\u4e00-\u9fd5a-zA-Z0-9]/g) || []) {
        if (RE_ENG.test(m)) out.push([m, RE_NUM.test(m) ? 'm' : 'eng']);
        else if (/[\u4e00-\u9fd5]/.test(m)) out.push([m, fallbackPos(m)]);
        else out.push([m, 'x']);
      }
    } else {
      for (const ch of buf) out.push([ch, fallbackPos(ch)]);
    }
    buf = '';
  };
  let x = 0;
  while (x < n) {
    const y = routeEnd[x];
    const word = block.slice(x, y + 1);
    if (y === x) {
      buf += word;
    } else {
      flushBuf();
      out.push([word, fallbackPos(word)]);
    }
    x = y + 1;
  }
  flushBuf();
  return out;
}

function segment(text) {
  const out = [];
  let last = 0;
  HAN_BLOCK.lastIndex = 0;
  let m;
  while ((m = HAN_BLOCK.exec(text)) !== null) {
    for (const ch of text.slice(last, m.index)) out.push([ch, 'x']);
    out.push(...cutBlock(m[0]));
    last = m.index + m[0].length;
  }
  for (const ch of text.slice(last)) out.push([ch, 'x']);
  return out;
}

// Emulation of jieba.cut_for_search used by ToneSandhi._split_word.
function subwordsOf(word) {
  const found = [];
  for (let len = 2; len <= word.length; len++) {
    for (let start = 0; start + len <= word.length; start++) {
      const sub = word.slice(start, start + len);
      if (FREQ.has(sub)) found.push(sub);
    }
  }
  found.sort((a, b) => a.length - b.length);
  return found;
}

// --- pypinyin INITIALS / FINALS_TONE3 emulation ---------------------------

function isHan(ch) {
  const cp = ch.codePointAt(0);
  return (cp === 0x3007 || (cp >= 0x3400 && cp <= 0x4dbf) ||
    (cp >= 0x4e00 && cp <= 0x9fff) || (cp >= 0xf900 && cp <= 0xfaff));
}

// Port of pypinyin.contrib.mmseg.Seg.cut (no_non_phrases=True).
function fmmCut(text) {
  const out = [];
  let remain = text;
  while (remain) {
    let matched = '';
    let lastValid = '';
    let lastIdx = 0;
    let broken = false;
    for (let i = 0; i < remain.length; i++) {
      const w = remain.slice(0, i + 1);
      if (PREFIX.has(w)) {
        matched = w;
        if (Object.prototype.hasOwnProperty.call(PHRASES, w)) {
          lastValid = w;
          lastIdx = i + 1;
        }
      } else {
        broken = true;
        if (lastValid) { out.push(lastValid); remain = remain.slice(lastIdx); }
        else if (matched) { out.push(matched); remain = remain.slice(matched.length); }
        else { out.push(remain[0]); remain = remain.slice(1); }
        break;
      }
    }
    if (!broken) {
      if (lastValid) { out.push(lastValid); remain = remain.slice(lastIdx); }
      else { out.push(remain); break; }
    }
  }
  return out;
}

function splitHanRuns(word) {
  const out = [];
  let cur = '';
  let curHan = null;
  for (const ch of word) {
    const han = isHan(ch);
    if (curHan !== null && han !== curHan) { out.push([cur, curHan]); cur = ''; }
    curHan = han;
    cur += ch;
  }
  if (cur) out.push([cur, curHan]);
  return out;
}

// Returns [orig_initials, orig_finals] exactly as pypinyin lazy_pinyin with
// Style.INITIALS / Style.FINALS_TONE3 and neutral_tone_with_five=True.
function getInitialsFinalsRaw(word) {
  const initials = [];
  const finals = [];
  for (const [run, han] of splitHanRuns(word)) {
    if (!han) {
      // pypinyin handle_nopinyin(errors='default') returns the non-Han run as-is.
      initials.push(run);
      finals.push(run);
      continue;
    }
    for (const seg of fmmCut(run)) {
      if (Object.prototype.hasOwnProperty.call(PHRASES, seg)) {
        for (const [ini, fin] of decode(PHRASES[seg])) { initials.push(ini); finals.push(fin); }
      } else {
        // pypinyin _phrase_pinyin(): non-phrase segments fall back per char.
        for (const ch of seg) {
          const code = CHARS[ch];
          if (code) {
            for (const [ini, fin] of decode(code)) { initials.push(ini); finals.push(fin); }
          } else { initials.push(''); finals.push('5'); }
        }
      }
    }
  }
  // pypinyin >= 0.44.0: '嗯' needs a non-empty final.
  for (let i = 0; i < word.length; i++) {
    if (word[i] === '嗯') finals[i] = 'n2';
  }
  return [initials, finals];
}

function getFinalsTone3(word) {
  return getInitialsFinalsRaw(word)[1];
}

function applyIFix(initials, finals) {
  for (let i = 0; i < finals.length; i++) {
    const v = finals[i];
    const c = initials[i];
    if (/^i\d/.test(v)) {
      if (c === 'z' || c === 'c' || c === 's') finals[i] = v.replace(/i/g, 'ii');
      else if (c === 'zh' || c === 'ch' || c === 'sh' || c === 'r') finals[i] = v.replace(/i/g, 'iii');
    }
  }
  return [initials, finals];
}

// --- ToneSandhi (port of misaki/tone_sandhi.py) ---------------------------

const MUST_NEUTRAL = new Set(`麻烦 麻利 鸳鸯 高粱 骨头 骆驼 马虎 首饰 馒头 馄饨 风筝 难为 队伍 阔气 闺女 门道 锄头 铺盖 铃铛 铁匠 钥匙 里脊 里头 部分 那么 道士 造化 迷糊 连累 这么 这个 运气 过去 软和 转悠 踏实 跳蚤 跟头 趔趄 财主 豆腐 讲究 记性 记号 认识 规矩 见识 裁缝 补丁 衣裳 衣服 衙门 街坊 行李 行当 蛤蟆 蘑菇 薄荷 葫芦 葡萄 萝卜 荸荠 苗条 苗头 苍蝇 芝麻 舒服 舒坦 舌头 自在 膏药 脾气 脑袋 脊梁 能耐 胳膊 胭脂 胡萝 胡琴 胡同 聪明 耽误 耽搁 耷拉 耳朵 老爷 老实 老婆 戏弄 将军 翻腾 罗嗦 罐头 编辑 结实 红火 累赘 糨糊 糊涂 精神 粮食 簸箕 篱笆 算计 算盘 答应 笤帚 笑语 笑话 窟窿 窝囊 窗户 稳当 稀罕 称呼 秧歌 秀气 秀才 福气 祖宗 砚台 码头 石榴 石头 石匠 知识 眼睛 眯缝 眨巴 眉毛 相声 盘算 白净 痢疾 痛快 疟疾 疙瘩 疏忽 畜生 生意 甘蔗 琵琶 琢磨 琉璃 玻璃 玫瑰 玄乎 狐狸 状元 特务 牲口 牙碜 牌楼 爽快 爱人 热闹 烧饼 烟筒 烂糊 点心 炊帚 灯笼 火候 漂亮 滑溜 溜达 温和 清楚 消息 浪头 活泼 比方 正经 欺负 模糊 槟榔 棺材 棒槌 棉花 核桃 栅栏 柴火 架势 枕头 枇杷 机灵 本事 木头 木匠 朋友 月饼 月亮 暖和 明白 时候 新鲜 故事 收拾 收成 提防 挖苦 挑剔 指甲 指头 拾掇 拳头 拨弄 招牌 招呼 抬举 护士 折腾 扫帚 打量 打算 打扮 打听 打发 扎实 扁担 戒指 懒得 意识 意思 悟性 怪物 思量 怎么 念头 念叨 别人 快活 忙活 志气 心思 得罪 张罗 弟兄 开通 应酬 庄稼 干事 帮手 帐篷 希罕 师父 师傅 巴结 巴掌 差事 工夫 岁数 屁股 尾巴 少爷 小气 小伙 将就 对头 对付 寡妇 家伙 客气 实在 官司 学问 字号 嫁妆 媳妇 媒人 婆家 娘家 委屈 姑娘 姐夫 妯娌 妥当 妖精 奴才 女婿 头发 太阳 大爷 大方 大意 大夫 多少 多么 外甥 壮实 地道 地方 在乎 困难 嘴巴 嘱咐 嘟囔 嘀咕 喜欢 喇嘛 喇叭 商量 唾沫 哑巴 哈欠 哆嗦 咳嗽 和尚 告诉 告示 含糊 吓唬 后头 名字 名堂 合同 吆喝 叫唤 口袋 厚道 厉害 千斤 包袱 包涵 匀称 勤快 动静 动弹 功夫 力气 前头 刺猬 刺激 别扭 利落 利索 利害 分析 出息 凑合 凉快 冷战 冤枉 冒失 养活 关系 先生 兄弟 便宜 使唤 佩服 作坊 体面 位置 似的 伙计 休息 什么 人家 亲戚 亲家 交情 云彩 事情 买卖 主意 丫头 丧气 两口 东西 东家 世故 不由 下水 下巴 上头 上司 丈夫 丈人 一辈 那个 菩萨 父亲 母亲 咕噜 邋遢 费用 冤家 甜头 介绍 荒唐 大人 泥鳅 幸福 熟悉 计划 扑腾 蜡烛 姥爷 照顾 喉咙 吉他 弄堂 蚂蚱 凤凰 拖沓 寒碜 糟蹋 倒腾 报复 逻辑 盘缠 喽啰 牢骚 咖喱 扫把 惦记`.split(' '));
const MUST_NOT_NEUTRAL = new Set(`男子 女子 分子 原子 量子 莲子 石子 瓜子 电子 人人 虎虎 幺幺 干嘛 学子 哈哈 数数 袅袅 局地 以下 娃哈哈 花花草草 留得 耕地 想想 熙熙 攘攘 卵子 死死 冉冉 恳恳 佼佼 吵吵 打打 考考 整整 莘莘 落地 算子 家家户户 青青`.split(' '));
const BU = '不';
const YI = '一';
const setTone = (final, tone) => final.slice(0, -1) + tone;
const lastTone = (final) => final[final.length - 1];
// Python str.isnumeric() includes Chinese numerals (一二三...), unlike JS \p{N}.
const isNumeric = (ch) => /[\d一二三四五六七八九十百千万亿〇零壹贰叁肆伍陆柒捌玖拾佰仟]/u.test(ch);

class ToneSandhi {
  _splitWord(word) {
    const subs = subwordsOf(word);
    // sorted by length ascending (stable), first subword
    const first = subs.length ? subs[0] : word[0];
    const idx = word.indexOf(first);
    return idx === 0
      ? [first, word.slice(first.length)]
      : [word.slice(0, word.length - first.length), first];
  }

  _neuralSandhi(word, pos, finals) {
    if (MUST_NOT_NEUTRAL.has(word)) return finals;
    for (let j = 0; j < word.length; j++) {
      if (j - 1 >= 0 && word[j] === word[j - 1] && pos[0] && 'nva'.includes(pos[0])) {
        finals[j] = setTone(finals[j], '5');
      }
    }
    const geIdx = word.indexOf('个');
    if (word.length >= 1 && '吧呢啊呐噻嘛吖嗨呐哦哒滴哩哟喽啰耶喔诶'.includes(word[word.length - 1])) {
      finals[finals.length - 1] = setTone(finals[finals.length - 1], '5');
    } else if (word.length >= 1 && '的地得'.includes(word[word.length - 1])) {
      finals[finals.length - 1] = setTone(finals[finals.length - 1], '5');
    } else if (word.length === 1 && '了着过'.includes(word) && ['ul', 'uz', 'ug'].includes(pos)) {
      finals[finals.length - 1] = setTone(finals[finals.length - 1], '5');
    } else if (word.length > 1 && '们子'.includes(word[word.length - 1]) && ['r', 'n'].includes(pos)) {
      finals[finals.length - 1] = setTone(finals[finals.length - 1], '5');
    } else if (word.length > 1 && '上下'.includes(word[word.length - 1]) && ['s', 'l', 'f'].includes(pos)) {
      finals[finals.length - 1] = setTone(finals[finals.length - 1], '5');
    } else if (word.length > 1 && '来去'.includes(word[word.length - 1]) &&
               '上下进出回过起开'.includes(word[word.length - 2])) {
      finals[finals.length - 1] = setTone(finals[finals.length - 1], '5');
    } else if ((geIdx >= 1 &&
               (isNumeric(word[geIdx - 1]) || '几有两半多各整每做是'.includes(word[geIdx - 1]))) ||
               word === '个') {
      finals[geIdx] = setTone(finals[geIdx], '5');
    } else if (MUST_NEUTRAL.has(word) || MUST_NEUTRAL.has(word.slice(-2))) {
      finals[finals.length - 1] = setTone(finals[finals.length - 1], '5');
    }

    const wordList = this._splitWord(word);
    const finalsList = [finals.slice(0, wordList[0].length), finals.slice(wordList[0].length)];
    for (let i = 0; i < wordList.length; i++) {
      const w = wordList[i];
      if (MUST_NEUTRAL.has(w) || MUST_NEUTRAL.has(w.slice(-2))) {
        finalsList[i][finalsList[i].length - 1] = setTone(finalsList[i][finalsList[i].length - 1], '5');
      }
    }
    return finalsList[0].concat(finalsList[1]);
  }

  _buSandhi(word, finals) {
    if (word.length === 3 && word[1] === BU) {
      finals[1] = setTone(finals[1], '5');
    } else {
      for (let i = 0; i < word.length; i++) {
        if (word[i] === BU && i + 1 < word.length && lastTone(finals[i + 1]) === '4') {
          finals[i] = setTone(finals[i], '2');
        }
      }
    }
    return finals;
  }

  _yiSandhi(word, finals) {
    if (word.includes(YI) && [...word].every(c => c === YI || isNumeric(c))) return finals;
    if (word.length === 3 && word[1] === YI && word[0] === word[2]) {
      finals[1] = setTone(finals[1], '5');
    } else if (word.startsWith('第一')) {
      finals[1] = setTone(finals[1], '1');
    } else {
      for (let i = 0; i < word.length; i++) {
        if (word[i] === YI && i + 1 < word.length) {
          if (lastTone(finals[i + 1]) === '4' || lastTone(finals[i + 1]) === '5') {
            finals[i] = setTone(finals[i], '2');
          } else if (!SANDHI_PUNC.has(word[i + 1])) {
            finals[i] = setTone(finals[i], '4');
          }
        }
      }
    }
    return finals;
  }

  _allToneThree(finals) {
    return finals.every(f => lastTone(f) === '3');
  }

  _threeSandhi(word, finals) {
    if (word.length === 2 && this._allToneThree(finals)) {
      finals[0] = setTone(finals[0], '2');
    } else if (word.length === 3) {
      const wordList = this._splitWord(word);
      if (this._allToneThree(finals)) {
        if (wordList[0].length === 2) {
          finals[0] = setTone(finals[0], '2');
          finals[1] = setTone(finals[1], '2');
        } else if (wordList[0].length === 1) {
          finals[1] = setTone(finals[1], '2');
        }
      } else {
        const finalsList = [finals.slice(0, wordList[0].length), finals.slice(wordList[0].length)];
        for (let i = 0; i < 2; i++) {
          const sub = finalsList[i];
          if (this._allToneThree(sub) && sub.length === 2) {
            sub[0] = setTone(sub[0], '2');
          } else if (i === 1 && !this._allToneThree(sub) &&
                     lastTone(sub[0]) === '3' && lastTone(finalsList[0][finalsList[0].length - 1]) === '3') {
            finalsList[0][finalsList[0].length - 1] = setTone(finalsList[0][finalsList[0].length - 1], '2');
          }
        }
        finals = finalsList[0].concat(finalsList[1]);
      }
    } else if (word.length === 4) {
      const finalsList = [finals.slice(0, 2), finals.slice(2)];
      finals = [];
      for (const sub of finalsList) {
        if (this._allToneThree(sub)) sub[0] = setTone(sub[0], '2');
        finals.push(...sub);
      }
    }
    return finals;
  }

  _mergeBu(seg) {
    const out = [];
    for (let i = 0; i < seg.length; i++) {
      let [word, pos] = seg[i];
      const lastWord = i > 0 ? seg[i - 1][0] : null;
      if (pos !== 'x' && pos !== 'eng' && lastWord === BU) word = lastWord + word;
      const nextPos = i + 1 < seg.length ? seg[i + 1][1] : null;
      if (word !== BU || nextPos === null || X_ENG.has(nextPos)) out.push([word, pos]);
    }
    return out;
  }

  _mergeYi(seg) {
    let out = [];
    let skipNext = false;
    for (let i = 0; i < seg.length; i++) {
      if (skipNext) { skipNext = false; continue; }
      const [word, pos] = seg[i];
      if (i - 1 >= 0 && word === YI && i + 1 < seg.length &&
          seg[i - 1][0] === seg[i + 1][0] && seg[i - 1][1] === 'v' &&
          !X_ENG.has(seg[i + 1][1])) {
        out[out.length - 1] = [out[out.length - 1][0] + YI + seg[i + 1][0], out[out.length - 1][1]];
        skipNext = true;
      } else out.push([word, pos]);
    }
    const out2 = [];
    for (const [word, pos] of out) {
      if (out2.length && out2[out2.length - 1][0] === YI && !X_ENG.has(pos)) {
        out2[out2.length - 1] = [out2[out2.length - 1][0] + word, out2[out2.length - 1][1]];
      } else out2.push([word, pos]);
    }
    return out2;
  }

  _isReduplication(word) {
    return word.length === 2 && word[0] === word[1];
  }

  _mergeContinuousThreeTones(seg) {
    const finalsList = seg.map(([word, pos]) => X_ENG.has(pos) ? ['0'] : getFinalsTone3(word));
    const mergeLast = new Array(seg.length).fill(false);
    const out = [];
    for (let i = 0; i < seg.length; i++) {
      const [word, pos] = seg[i];
      if (!X_ENG.has(pos) && i - 1 >= 0 &&
          this._allToneThree(finalsList[i - 1]) && this._allToneThree(finalsList[i]) &&
          !mergeLast[i - 1]) {
        if (!this._isReduplication(seg[i - 1][0]) &&
            seg[i - 1][0].length + word.length <= 3) {
          out[out.length - 1][0] += word;
          mergeLast[i] = true;
        } else out.push([word, pos]);
      } else out.push([word, pos]);
    }
    return out;
  }

  _mergeContinuousThreeTones2(seg) {
    const finalsList = seg.map(([word, pos]) => X_ENG.has(pos) ? ['0'] : getFinalsTone3(word));
    const mergeLast = new Array(seg.length).fill(false);
    const out = [];
    for (let i = 0; i < seg.length; i++) {
      const [word, pos] = seg[i];
      if (!X_ENG.has(pos) && i - 1 >= 0 &&
          lastTone(finalsList[i - 1][finalsList[i - 1].length - 1]) === '3' &&
          lastTone(finalsList[i][0]) === '3' && !mergeLast[i - 1]) {
        if (!this._isReduplication(seg[i - 1][0]) &&
            seg[i - 1][0].length + word.length <= 3) {
          out[out.length - 1][0] += word;
          mergeLast[i] = true;
        } else out.push([word, pos]);
      } else out.push([word, pos]);
    }
    return out;
  }

  _mergeEr(seg) {
    const out = [];
    for (let i = 0; i < seg.length; i++) {
      const [word, pos] = seg[i];
      if (i - 1 >= 0 && word === '儿' && !X_ENG.has(out[out.length - 1][1])) {
        out[out.length - 1][0] += word;
      } else out.push([word, pos]);
    }
    return out;
  }

  _mergeReduplication(seg) {
    const out = [];
    for (let i = 0; i < seg.length; i++) {
      const [word, pos] = seg[i];
      if (out.length && word === out[out.length - 1][0] && !X_ENG.has(pos)) {
        out[out.length - 1][0] += word;
      } else out.push([word, pos]);
    }
    return out;
  }

  preMergeForModify(seg) {
    seg = this._mergeBu(seg);
    seg = this._mergeYi(seg);
    seg = this._mergeReduplication(seg);
    seg = this._mergeContinuousThreeTones(seg);
    seg = this._mergeContinuousThreeTones2(seg);
    seg = this._mergeEr(seg);
    return seg;
  }

  modifiedTone(word, pos, finals) {
    finals = this._buSandhi(word, finals);
    finals = this._yiSandhi(word, finals);
    finals = this._neuralSandhi(word, pos, finals);
    finals = this._threeSandhi(word, finals);
    return finals;
  }
}

// --- ZHFrontend ----------------------------------------------------------

const MUST_ERHUA = new Set(['小院儿', '胡同儿', '范儿', '老汉儿', '撒欢儿', '寻老礼儿', '妥妥儿', '媳妇儿']);
const NOT_ERHUA = new Set(`虐儿 为儿 护儿 瞒儿 救儿 替儿 有儿 一儿 我儿 俺儿 妻儿 拐儿 聋儿 乞儿 患儿 幼儿 孤儿 婴儿 婴幼儿 连体儿 脑瘫儿 流浪儿 体弱儿 混血儿 蜜雪儿 舫儿 祖儿 美儿 应采儿 可儿 侄儿 孙儿 侄孙儿 女儿 男儿 红孩儿 花儿 虫儿 马儿 鸟儿 猪儿 猫儿 狗儿 少儿`.split(' '));

function isWhitespace(s) {
  return /^\s+$/.test(s);
}

function allCJK(word) {
  let min = Infinity, max = -Infinity;
  for (const ch of word) {
    const cp = ch.codePointAt(0);
    if (cp < min) min = cp;
    if (cp > max) max = cp;
  }
  return min >= 0x4e00 && max <= 0x9fff;
}

export function createZhFrontend({ unk = UNK } = {}) {
  const toneModifier = new ToneSandhi();

  function mergeErhua(initials, finals, word, pos) {
    // fix er1
    for (let i = 0; i < finals.length; i++) {
      if (i === finals.length - 1 && word[i] === '儿' && finals[i] === 'er1') finals[i] = 'er2';
    }
    if (!MUST_ERHUA.has(word) && (NOT_ERHUA.has(word) || ['a', 'j', 'nr'].includes(pos))) {
      return [initials, finals];
    }
    if (finals.length !== word.length) return [initials, finals];
    const newI = [];
    const newF = [];
    for (let i = 0; i < finals.length; i++) {
      const phn = finals[i];
      if (i === finals.length - 1 && word[i] === '儿' &&
          (phn === 'er2' || phn === 'er5') &&
          !NOT_ERHUA.has(word.slice(-2)) && newF.length) {
        newF[newF.length - 1] = newF[newF.length - 1].slice(0, -1) + 'R' + lastTone(newF[newF.length - 1]);
      } else {
        newI.push(initials[i]);
        newF.push(phn);
      }
    }
    return [newI, newF];
  }

  return {
    unk,
    __call__(text, withErhua = true) {
      let segCut = segment(String(text));
      segCut = toneModifier.preMergeForModify(segCut);
      const tokens = [];
      for (let [word, pos] of segCut) {
        if (pos === 'x' && allCJK(word)) pos = 'X';
        else if (pos !== 'x' && FRONTEND_PUNC.has(word)) pos = 'x';
        const tk = { text: word, tag: pos, whitespace: '', phonemes: null };
        if (pos === 'x' || pos === 'eng') {
          if (!isWhitespace(word)) {
            if (pos === 'x' && FRONTEND_PUNC.has(word)) tk.phonemes = word;
            tokens.push(tk);
          } else if (tokens.length) {
            tokens[tokens.length - 1].whitespace += word;
          }
          continue;
        } else if (tokens.length && !X_ENG.has(tokens[tokens.length - 1].tag) &&
                   !tokens[tokens.length - 1].whitespace) {
          tokens[tokens.length - 1].whitespace = '/';
        }
        let [subI, subF] = applyIFix(...getInitialsFinalsRaw(word));
        subF = toneModifier.modifiedTone(word, pos, subF);
        if (withErhua) [subI, subF] = mergeErhua(subI, subF, word, pos);
        const phones = [];
        for (let i = 0; i < Math.min(subI.length, subF.length); i++) {
          const c = subI[i], v = subF[i];
          if (c) phones.push(c);
          if (v && (!FRONTEND_PUNC.has(v) || v !== c)) phones.push(v);
        }
        const joined = phones.join('_').replaceAll('_eR', '_er').replaceAll('R', '_R');
        const parts = joined.replace(/(?=\d)/g, '_').split('_');
        tk.phonemes = parts.map(p => Object.prototype.hasOwnProperty.call(ZH_MAP, p) ? ZH_MAP[p] : unk).join('');
        tokens.push(tk);
      }
      const result = tokens.map(tk => (tk.phonemes == null ? unk : tk.phonemes) + tk.whitespace).join('');
      return [result, tokens];
    },
  };
}
