#!/usr/bin/env python3
"""Check Japanese source text, generated resources and an offline package build."""
import json
import re
import shutil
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

# Match the Store's ID and safeRel rules without importing the separate Store repo.
listing = json.loads((ROOT / 'mgu-repo.json').read_text(encoding='utf-8'))
entry, = listing['components']
assert listing['schema'] == 1 and entry['kind'] == 'app' and not {'apps', 'tools'} & listing.keys()
assert re.fullmatch(r'[a-z0-9][a-z0-9_-]{0,63}', entry['id']) and entry['id'] == MANIFEST['id']
build_config = entry['build']
assert build_config['args'] == ['{id}'] and build_config['output'] == 'dist/{id}@{version}.tgz'
assert build_config['sdk'] == 'oap-sdk'
assert {'LICENSE', 'NOTICE.zh-CN.md', build_config['sdk']} <= set(build_config['shared'])
for rel in [entry['path'], build_config['python'], *build_config['shared']]:
    assert '\\' not in rel and all(part not in ('', '.', '..') for part in rel.split('/')), rel
    assert rel == build_config['sdk'] or (ROOT / rel).exists(), rel
assert ROOT / entry['path'] == APP and (ROOT / build_config['python']).is_file()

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
    source_text.update(button[1] for button in screen.get('buttons', []))
    source_text.update(item[2] for item in screen.get('items', []))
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

# Canvas labels can also be arguments to G helpers, ternary branches or entries
# in the data arrays passed to those helpers. Only whole literals are keys;
# fragments of interpolated labels are checked by the runtime test.
literal = r"'((?:\\.|[^'\\\n])*)'"
arg = r"(?:[^,()\n]|\([^()\n]*\))*"
for file in (APP / 'main.js',):
    source = file.read_text(encoding='utf-8')
    draw_arg = re.compile(r'\b(?:G\.(?:button|panel)\((?:' + arg + r',){6}|(?:cv|r)\.text\()'
                          r"((?:'(?:\\.|[^'\\\n])*'|[^,'\n])*)")
    for match in draw_arg.finditer(source):
        label = match[1]
        # Only parse a literal in the label, not a comparison such as
        # part === 'all' or a prefix such as 'Animation for ' + mode.
        for value in re.findall(r'(?:^|[?:])\s*' + literal + r'\s*(?=:|$)', label):
            if re.search(r'[a-zA-Z]', value):
                source_text.add(value.replace("\\'", "'"))
    for value in re.findall(r"\[(?:'[\w-]+'|\d+),\s*" + literal + r'\s*\]', source):
        if re.match(r'[A-Z]', value):
            source_text.add(value.replace("\\'", "'"))
    for name in ('TABS', 'MODE_NAMES', 'LOOKS', 'ORDER_NAMES', 'togs'):
        for body in re.findall(r'\bconst ' + name + r' = ([^;]+);', source):
            source_text.update(v for v in re.findall(literal, body) if re.match(r'[A-Z]', v))
    for value in re.findall(r"\btog\('[\w-]+',\s*" + literal, source):
        source_text.add(value)
logic = (APP / 'ambient.js').read_text(encoding='utf-8')
source_text.update(re.findall(r"(?:return |done\(|result = )'([A-Z][^']+)'", logic))
assert not source_text - CATALOG.keys(), sorted(source_text - CATALOG.keys())

spec = localize_spec(MANIFEST)
assert spec['title'] == MANIFEST['texts']['ja']['title'] == 'アンビエントライト'
assert spec['description'] == MANIFEST['texts']['ja']['description']
VERSION = '2.8.34'
assert spec['version'] == VERSION and spec['loggingId'] == 'OAJ1'
assert localize_spec(MANIFEST, 'en')['version'] == VERSION + '-en.1'
assert localize_spec(MANIFEST, 'ko')['version'] == VERSION + '-ko.2'
assert spec['settings'] == [] and 'requires' not in spec
assert set(spec['signals']) == {
    'de.bmw.infotainment.misc.ComfortFunctionIuK', 'de.bmw.infrastructure.VehicleInformation',
    'de.bmw.infotainment.vehicle.Vehicle2',
}
assert spec['signals']['de.bmw.infotainment.vehicle.Vehicle2'] == {
    '_optional': 'Confirm zero speed', 'statusCarSpeed2': 'rs',
}
assert spec['autostart'] is True and spec['signals'] == MANIFEST['signals']
assert {(iface, key) for iface, fields in spec['signals'].items()
        for key, flags in fields.items() if not key.startswith('_') and 'w' in flags} == {
    ('de.bmw.infotainment.misc.ComfortFunctionIuK', 'ambientLightInteriorColour'),
}
for original, translated in zip(MANIFEST['settings'], spec['settings']):
    assert translated == dict(original, label=CATALOG[original['label']], **(
        {'options': [[key, CATALOG[name]] for key, name in original['options']]}
        if 'options' in original else {})), original['key']

font = KIT / 'localization/fonts/cjk-ja.json'
data = json.loads(font.read_text(encoding='utf-8'))
assert data['family'] == 'cjk' and data['source'] == 'Noto Sans CJK JP Medium (OFL-1.1)'
assert data['fontSha256'] == '197d5e1e019faca33a4d55931c7d68b8056f3b97cb862049f5cb8de9efdfb8ce'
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
    apps = Path(tmp) / 'apps'
    shutil.copytree(APP, apps / APP.name)
    renamed = apps / (APP.name + '2')
    shutil.copytree(APP, renamed)
    (renamed / 'app.json').write_text(json.dumps(dict(MANIFEST, id=renamed.name)), encoding='utf-8')
    with patch.multiple(build, SDK=str(sdk), DIST=tmp, APPS=str(apps)):
        build.build(APP.name)
        build.build(renamed.name)
    with tarfile.open(Path(tmp) / f'ambient_config_ja@{VERSION}.tgz') as bundle:
        def read(path):
            with bundle.extractfile('package/' + path) as f:
                return f.read()

        package = json.loads(read('package.json'))
        assert package['description'] == spec['description']
        assert package['license'] == 'MIT'
        locale = json.loads(read('javascript/kit/locale.json'))
        assert locale == {'language': 'ja', 'strings': CATALOG, 'credit': ''}
        assert json.loads(read('javascript/kit/app-spec.json'))['settings'] == spec['settings']
        assert read('javascript/kit/fonts/cjk.json') == font.read_bytes()
        assert read('javascript/kit/fonts/OFL-NotoSansJP.txt') == (font.parent / 'OFL-NotoSansJP.txt').read_bytes()
        for legal in ('LICENSE', 'NOTICE.zh-CN.md'):
            assert read(legal) == (ROOT / legal).read_bytes()
        assert not any(n in bundle.getnames() for n in (
            'package/javascript/kit/fonts/OFL-NotoSansSC.txt', 'package/javascript/kit/fonts/korean.json'))
        assert json.loads(read('rhmiData/application.json'))['application']['defaultLanguage'] == 'ja_JP'
        prefix = 'rhmiData/variantGroups/Common/texts/'
        tables = {lang: json.loads(read(prefix + lang + '.json')) for lang in build.LANGS}
        assert len(tables) == 33 and all(tbl == tables['ja_JP'] for tbl in tables.values())
        values = set(tables['ja_JP'].values())
        assert {spec['title'], CREDIT['settingsTitle'], CREDIT['settingsLink']} <= values
        assert {f'純正色 {i}' for i in range(1, 13)} <= values
        assert all(s['label'] in values for s in spec['settings'] if not s.get('hidden'))
        assert not any(s['label'] in values for s in MANIFEST['settings'])
        shipped = (json.loads(bundle.extractfile(n).read()) for n in bundle.getnames()
                   if n.startswith('package/javascript/kit/fonts/') and n.endswith('.json'))
        sizes = [size for atlas_file in shipped for size in atlas_file['sizes']]
        assert all(s['atlasW'] <= 1024 and s['atlasH'] <= 4096 for s in sizes)
        assert sum(s['atlasH'] for s in sizes) < 8192
    subprocess.run(['node', str(KIT / 'tools/test_ja.js'), str(Path(tmp) / APP.name)], cwd=ROOT, check=True)
    with tarfile.open(Path(tmp) / f'ambient_config_ja2@{VERSION}.tgz') as copied:
        def read_copy(path):
            return copied.extractfile('package/' + path).read()
        assert json.loads(read_copy('package.json'))['name'] == renamed.name
        assert json.loads(read_copy('javascript/kit/locale.json')) == locale
        assert json.loads(read_copy('javascript/kit/app-spec.json'))['title'] == spec['title']
        assert read_copy('javascript/kit/fonts/cjk.json') == font.read_bytes()
    with patch.multiple(build, SDK=str(sdk), DIST=tmp, APPS=str(apps)):
        build.build(APP.name, 'en')
    with tarfile.open(Path(tmp) / f'ambient_config_ja@{VERSION}-en.1.tgz') as english:
        def read_en(path):
            return json.load(english.extractfile('package/' + path))
        assert read_en('package.json')['version'] == VERSION + '-en.1'
        assert read_en('package.json')['license'] == 'MIT'
        assert read_en('javascript/kit/app-spec.json')['title'] == MANIFEST['title']
        en_locale = read_en('javascript/kit/locale.json')
        assert en_locale['language'] == 'en' and en_locale['hmiStrings']['zh-CN']
        assert en_locale['hmiLanguages'] == {'CHINESISCH_SIMPLE': 'zh-CN', 'KANTONESISCH_SIMPLE': 'zh-CN'}
        en_manifest = english.extractfile('package/manifest.json').read()
        assert b'de.bmw.infotainment.hmi.hmicontext.HMIContext' in en_manifest
        assert b'currentDisplayLanguage' in en_manifest
        for tag in ('zh_CN', 'zh_yue_Hans_CN'):
            tbl = read_en(prefix + tag + '.json')
            assert tbl != read_en(prefix + 'en_GB.json') and '氛围灯设置' in tbl.values()

    # Model Store's checkout: only the declared component and shared inputs,
    # not any other app, runtime fixture, or repository-wide assets.
    store = Path(tmp) / 'store'
    for rel in {entry['path'], build_config['python'], *build_config['shared']}:
        src = sdk if rel == build_config['sdk'] else ROOT / rel
        dst = store / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        (shutil.copytree if src.is_dir() else shutil.copy2)(src, dst)
    subprocess.run([sys.executable, build_config['python'], APP.name], cwd=store, check=True)
    with tarfile.open(store / 'dist' / f'{APP.name}@{VERSION}.tgz') as shared:
        def read_store(name):
            return json.load(shared.extractfile('package/' + name))
        package = read_store('package.json')
        assert package['mguAppStartType'] == 'autostart'
        assert package['license'] == 'MIT'
        assert shared.extractfile('package/LICENSE').read() == (ROOT / 'LICENSE').read_bytes()
        assert shared.extractfile('package/NOTICE.zh-CN.md').read() == (ROOT / 'NOTICE.zh-CN.md').read_bytes()
        assert read_store('manifest.json') == build.manifest_for(json.loads(json.dumps(spec)))
        assert read_store('rhmiData/application.json')['application']['defaultLanguage'] == 'ja_JP'
        assert {n.removeprefix('package/javascript/') for n in shared.getnames()
                if re.fullmatch(r'package/javascript/[^/]+\.js', n)} == {
                    'app.js', 'ambient.js', 'foreground.js',
                }

    for hmi in ('ID7', 'ID8'):
        xml, ui, texts, *_ = build.build_ui(spec, 'ja', hmi)
        names = {c['name']: c for st in ui['containers'].values() for c in st['components'].values()}
        for i in range(1, 13):
            row = names[f'COLOUR_{i}']
            assert row['type'] == 'button' and row['properties']['Focusable']['value'] == 3
            assert len(row['rows']) == 1
    # No change for an app that hasn't opted in to a license declaration.
    unlicensed = {key: value for key, value in MANIFEST.items() if key != 'license'}
    (store / entry['path'] / 'app.json').write_text(json.dumps(unlicensed), encoding='utf-8')
    subprocess.run([sys.executable, build_config['python'], APP.name, '--preview-only'], cwd=store, check=True)
    fallback = store / 'dist' / APP.name / 'source' / 'package.json'
    assert json.loads(fallback.read_text(encoding='utf-8'))['license'] == 'UNLICENSED'
print('PASS: %d catalog rows, %d glyphs, 33 Japanese HMI tables, %d packaged atlas rows' %
      (len(CATALOG), len(atlas['glyphs']), sum(s['atlasH'] for s in sizes)))
