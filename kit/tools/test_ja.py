#!/usr/bin/env python3
"""Check Japanese source text, generated resources and an offline package build."""
import json
import re
import subprocess
import sys
import tarfile
import tempfile
import unicodedata
from collections import Counter
from pathlib import Path
from unittest.mock import patch

import build
from localize import localize_spec

ROOT = Path(__file__).resolve().parents[2]
APP = ROOT / 'apps/ambient_config_ja'
KIT = ROOT / 'kit'
MANIFEST = json.loads((APP / 'app.json').read_text(encoding='utf-8'))
TSV = KIT / 'runtime/locales/ja.tsv'
CATALOG = json.loads(TSV.with_suffix('.json').read_text(encoding='utf-8'))
CREDIT = json.loads((KIT / 'localization/credit.ja.json').read_text(encoding='utf-8'))

rows = [line.split('\t') for line in TSV.read_text(encoding='utf-8').splitlines()
        if line and not line.startswith('#')]
assert len(rows) == len(CATALOG) > 500 and dict(rows) == CATALOG
for key, value in rows:
    assert key and value and key == key.strip() and value == value.strip()
    assert Counter(re.findall(r'\{\d+\}', key)) == Counter(re.findall(r'\{\d+\}', value)), key
    if '|' in key:
        assert key.count('|') == 1 and '|' not in value

source_text = {MANIFEST['title'], MANIFEST['description'], 'Settings'}
for screen in MANIFEST['screens']:
    source_text.add(screen['title'])
    source_text.update(button[1] for button in screen['buttons'])
for setting in MANIFEST['settings']:
    source_text.add(setting['label'])
    source_text.update(o[1] for o in setting.get('options', []))
for file in list(APP.glob('*.js')) + [KIT / 'runtime' / (f + '.js') for f in
                                     ('mgu', 'gauges', 'kitpages', 'qrlog', 'sheet')]:
    source = file.read_text(encoding='utf-8')
    # Literal first arguments in direct drawing and translation calls.
    for literal in re.findall(r"(?:\b(?:translate|localizeLabel)|\b(?:cv|r)\.text)\('((?:\\.|[^'\\])*)'(?=\s*[,)]|$)", source):
        if re.search(r'[a-zA-Z]', literal):
            source_text.add(literal.replace("\\'", "'"))
assert not source_text - CATALOG.keys(), sorted(source_text - CATALOG.keys())

spec = localize_spec(MANIFEST)
assert spec['title'] == MANIFEST['texts']['ja']['title'] == 'アンビエントライト'
assert spec['description'] == MANIFEST['texts']['ja']['description']
assert spec['version'] == '2.8.33' and spec['loggingId'] == 'OAJ1'
assert localize_spec(MANIFEST, 'en')['version'] == '2.8.33-en.1'
assert localize_spec(MANIFEST, 'ko')['version'] == '2.8.33-ko.2'
assert len(spec['settings']) == 33 and spec['signals'] == MANIFEST['signals']
for original, translated in zip(MANIFEST['settings'], spec['settings']):
    assert translated == dict(original, label=CATALOG[original['label']], **(
        {'options': [[key, CATALOG[name]] for key, name in original['options']]}
        if 'options' in original else {})), original['key']
for key in ('strobe', 'stealth', 'strobeLever', 'strobeLeverDriving'):
    assert next(s['default'] for s in spec['settings'] if s['key'] == key) is False

font = KIT / 'localization/fonts/cjk-ja.json'
data = json.loads(font.read_text(encoding='utf-8'))
assert data['family'] == 'cjk' and data['source'].startswith('Noto Sans CJK JP')
assert data['fontSha256'] == 'b76b0433203017ca80401b2ee0dd69350349871c4b19d504c34dbdd80541690a'
atlas, = data['sizes']
assert atlas['atlasW'] == 1024 and atlas['atlasH'] <= 2048
kana = {chr(cp) for first, last in ((0x3040, 0x30FF), (0x31F0, 0x31FF), (0xFF66, 0xFF9F))
        for cp in range(first, last + 1) if unicodedata.category(chr(cp)) != 'Cn'}
needed = (set(''.join(CATALOG.values()) + CREDIT['_'] + CREDIT['corner'] + CREDIT['settingsTitle']
              + CREDIT['settingsLink'] + ''.join(CREDIT['comment'])) | kana) - set('\n\r\t')
assert not needed - {chr(int(k)) for k in atlas['glyphs']}

# The stub lives outside the checkout and is removed even if an assertion fails.
with tempfile.TemporaryDirectory(prefix='mgu-ja-test-') as tmp:
    sdk = Path(tmp) / 'oap-sdk'
    sdk.mkdir()
    (sdk / 'index.js').write_text('module.exports = {}; // fixture, never install\n', encoding='utf-8')
    (sdk / 'package.json').write_text('{"name":"oap-sdk","version":"0.0.0","main":"index.js"}', encoding='utf-8')
    with patch.object(build, 'SDK', str(sdk)), patch.object(build, 'DIST', tmp):
        build.build(APP.name)
    with tarfile.open(Path(tmp) / 'ambient_config_ja@2.8.33.tgz') as bundle:
        def read(path):
            with bundle.extractfile('package/' + path) as f:
                return f.read()

        assert json.loads(read('package.json'))['description'] == spec['description']
        locale = json.loads(read('javascript/kit/locale.json'))
        assert locale == {'language': 'ja', 'strings': CATALOG, 'credit': ''}
        assert json.loads(read('javascript/kit/app-spec.json'))['settings'] == spec['settings']
        assert read('javascript/kit/fonts/cjk.json') == font.read_bytes()
        assert read('javascript/kit/fonts/OFL-NotoSansJP.txt') == (font.parent / 'OFL-NotoSansJP.txt').read_bytes()
        assert not any(n in bundle.getnames() for n in (
            'package/javascript/kit/fonts/OFL-NotoSansSC.txt', 'package/javascript/kit/fonts/korean.json'))
        assert json.loads(read('rhmiData/application.json'))['application']['defaultLanguage'] == 'ja_JP'
        prefix = 'rhmiData/variantGroups/Common/texts/'
        tables = {lang: json.loads(read(prefix + lang + '.json')) for lang in build.LANGS}
        assert len(tables) == 33 and all(tbl == tables['ja_JP'] for tbl in tables.values())
        values = set(tables['ja_JP'].values())
        assert {'設定', spec['title'], CREDIT['settingsTitle'], CREDIT['settingsLink']} <= values
        assert all(s['label'] in values for s in spec['settings'] if not s.get('hidden'))
        assert not any(s['label'] in values for s in MANIFEST['settings'])
        shipped = (json.loads(bundle.extractfile(n).read()) for n in bundle.getnames()
                   if n.startswith('package/javascript/kit/fonts/') and n.endswith('.json'))
        sizes = [size for atlas_file in shipped for size in atlas_file['sizes']]
        assert all(s['atlasW'] <= 1024 and s['atlasH'] <= 4096 for s in sizes)
        assert sum(s['atlasH'] for s in sizes) < 8192
    subprocess.run(['node', str(KIT / 'tools/test_ja.js'), str(Path(tmp) / APP.name)], cwd=ROOT, check=True)
print('PASS: %d catalog rows, %d glyphs, 33 Japanese HMI tables, %d packaged atlas rows' %
      (len(CATALOG), len(atlas['glyphs']), sum(s['atlasH'] for s in sizes)))
