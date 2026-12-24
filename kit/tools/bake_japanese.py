#!/usr/bin/env python3
"""Bake the Japanese UI atlas from Noto Sans CJK JP Medium (TTC face 0).

python3 kit/tools/bake_japanese.py [path/to/NotoSansCJK-Medium.ttc]
Regeneration needs Pillow and the fonts-noto-cjk 2.004 TTC, not the app build.
"""
import argparse
import hashlib
import json
from pathlib import Path
import unicodedata

from PIL import ImageFont

import bake_fonts as baker

ROOT = Path(__file__).resolve().parent.parent.parent
SHA256 = '197d5e1e019faca33a4d55931c7d68b8056f3b97cb862049f5cb8de9efdfb8ce'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('font', nargs='?', type=Path,
                        default=Path('/usr/share/fonts/opentype/noto/NotoSansCJK-Medium.ttc'))
    font = parser.parse_args().font
    if not font.is_file() or hashlib.sha256(font.read_bytes()).hexdigest() != SHA256:
        raise SystemExit('Noto Sans CJK Medium TTC 2.004 missing or SHA-256 mismatch')
    baker.load = lambda _name, _var, size: ImageFont.truetype(str(font), size, index=0)
    words = json.loads((ROOT / 'kit/runtime/locales/ja.json').read_text(encoding='utf-8'))
    credit = (ROOT / 'kit/localization/credit.ja.json').read_text(encoding='utf-8')
    chars = set(baker.TEXT + ''.join(words.values()) + credit) - set('\n\r\t')
    # The assigned hiragana, katakana, small katakana and half-width kana
    # in the BMP all route to cjk in fonts.js.
    for first, last in ((0x3040, 0x30FF), (0x31F0, 0x31FF), (0xFF66, 0xFF9F)):
        chars.update(chr(cp) for cp in range(first, last + 1) if unicodedata.category(chr(cp)) != 'Cn')
    # This Noto face has × but not the stylistic cross from bake_fonts.TEXT.
    chars.remove('✕')
    probe = baker.load(None, None, 32)
    missing = bytes(probe.getmask('\uffff'))
    for ch in sorted(chars):
        if bytes(probe.getmask(ch)) == missing:
            raise SystemExit('Font has no glyph for U+%04X' % ord(ch))
    for size in range(64, 23, -1):
        atlas = baker.bake(font.name, None, size, ''.join(sorted(chars)))
        if atlas['atlasH'] <= 2048:
            break
    else:
        raise SystemExit('Japanese atlas exceeds its reserved GPU budget')
    atlas['glyphs'][ord('✕')] = list(atlas['glyphs'][ord('×')])
    cache_key = hashlib.sha256(json.dumps(atlas, separators=(',', ':')).encode()).hexdigest()[:16]
    data = {'family': 'cjk', 'source': 'Noto Sans CJK JP Medium (OFL-1.1)', 'fontSha256': SHA256,
            'cacheKey': cache_key, 'sizes': [atlas]}
    out = ROOT / 'kit/localization/fonts/cjk-ja.json'
    out.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print('Japanese: %d glyphs, %d px, %d x %d, %d bytes' %
          (len(atlas['glyphs']), size, atlas['atlasW'], atlas['atlasH'], out.stat().st_size))


if __name__ == '__main__':
    main()
