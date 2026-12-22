#!/usr/bin/env python3
"""Generate test/zh-fixtures.json from Python misaki ZHFrontend (version 1.1)
with large_pinyin.load patched to a no-op, matching Kuih's rojak_g2p.
Run with C:\\workspace\\kuih-tts-js\\.venv\\Scripts\\python.exe."""
import json
from pathlib import Path

from pypinyin_dict.phrase_pinyin_data import large_pinyin
large_pinyin.load = lambda: None

from misaki.zh import ZHG2P  # noqa: E402

SENTENCES = [
    '我帮你check一下',
    '明天早上十点，我们在楼下见，可以吗？',
    '这个周末我们一起去吃海南鸡饭吧。',
    '请问你们几点开门？',
    '这个地方很cantik，下次我们再来。',
    '你好，请问去茨厂街怎么走？',
    '我想买一杯teh tarik，不要太甜。',
    '今天天气很热，我们喝点冰水吧。',
    '他昨天去了夜市，买了很多东西。',
    '你不喜欢吃辣吗？',
    '我昨天不合格，今天要再试一次。',
    '一块钱三个，买两个比较便宜。',
    '她给我们介绍了几家好吃的餐厅。',
    '放学以后，我在图书馆等你。',
    '这个电影我看过两遍了。',
    '老板，这盘炒粿条多少钱？',
    '我们坐地铁去，比较不会塞车。',
    '别急，慢慢来，时间还早。',
    '姐姐的小孩儿很可爱。',
    '他走路不太方便，你去帮帮他。',
    '明天可能会下雨，记得带伞。',
    '你们几个人一起来的？',
    '我听不懂，可以再说一遍吗？',
    '这家店的咖喱面很好吃，下次带朋友来。',
    '生日快乐！祝你身体健康，万事如意。',
    '我本来不想去，后来还是去了。',
    '请你帮我把这个文件发给经理。',
    '周末我们一家去云顶玩，好不好？',
    '他一边吃饭一边看手机，不太好。',
    '今天星期几？我忘记了。',
    '嗯，我想想，大概是可以的。',
    '不客气，有需要再找我。',
    '老板，可以刷卡吗？我现金不够。',
    '这个价格太贵了，能不能便宜一点？',
    '我们先坐下来，慢慢聊吧。',
    '一点儿也不难。',
    '小伙儿长得挺精神。',
    '好不好？行不行？',
    '我要一份nasi lemak，再加一杯kopi。',
    '明天见，拜拜！',
    '这儿有个小院儿，挺安静的。',
    '嗯……我不知道，你问问别人吧。',
    '他买了个暖和的外套儿。',
]

g2p = ZHG2P(version='1.1', en_callable=lambda x: '')
fixtures = []
for text in SENTENCES:
    result, tokens = g2p.frontend(text)
    fixtures.append({
        'text': text,
        'result': result,
        'tokens': [
            {'text': t.text, 'tag': t.tag, 'whitespace': t.whitespace,
             'phonemes': t.phonemes}
            for t in (tokens or [])
        ],
    })

dest = Path(__file__).resolve().parent.parent / 'test' / 'zh-fixtures.json'
dest.write_text(json.dumps(fixtures, ensure_ascii=False, indent=2), encoding='utf-8')
print('wrote', len(fixtures), 'fixtures to', dest, dest.stat().st_size, 'bytes')
