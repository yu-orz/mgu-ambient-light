'use strict';
const assert = require('assert');
const path = require('path');
const { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '../..');
const app = 'ambient_config_ja';
const stage = path.resolve(process.argv[2] || path.join(root, 'dist', app));
if (!process.argv[2]) {
    const result = spawnSync(process.env.MGU_TEST_PYTHON || (process.platform === 'win32' ? 'python' : 'python3'),
        [path.join(__dirname, 'build.py'), app, '--preview-only'], { cwd: root, encoding: 'utf8' });
    assert.strictEqual(result.status, 0, result.stderr);
}
const kit = path.join(stage, 'source/javascript/kit');
const { t, plural, getLanguage, followsHmi, wrapJapanese } = require(path.join(kit, 'i18n'));
const fonts = require(path.join(kit, 'fonts'));
const { Canvas } = require(path.join(kit, 'canvas'));
const { Recorder, play, atlasList } = require(path.join(kit, 'record'));
const { historySheet, kitRows } = require(path.join(kit, 'kitpages'));

assert.strictEqual(getLanguage(), 'ja');
assert.strictEqual(followsHmi, false);
assert.strictEqual(t('Ambient config'), 'アンビエントライト');
assert.strictEqual(t('Select P and stop the car'), 'Pレンジに入れて停車してください');
assert.strictEqual(t('Colour could not be sent'), '色を送信できませんでした');
assert.strictEqual(t('Applying colour...'), '色を送信中…');
assert.strictEqual(t('Upper: Red, 80%'), '上側：赤、80%');
assert.strictEqual(t('Page 2 of 5'), '2 ／ 5 ページ');
assert.strictEqual(t('Size: Medium'), 'サイズ：中');
assert.strictEqual(t('手動：夜間は照度を下げる：オフ > オン (+2 more)'), '手動：夜間は照度を下げる：オフ > オン（他 2 件）');
assert.strictEqual(t('STOPPED BY STOP ALL (from x)'), '一括停止中 (from x)');
assert.strictEqual(t('STOPPED BY STOP ALL  (from x)'), '一括停止中（x から操作）');
assert.strictEqual(plural(1, 'item', 'items'), '件');
assert.strictEqual(plural(3, 'item', 'items'), '件');
const historySettings = {
    history: () => [{ at: 0, by: 'user', changes: [{ key: 'nightDim', from: false, to: true }] }],
    item: () => ({ label: 'Dimmer at night', type: 'bool' }),
};
const history = historySheet(historySettings);
assert.strictEqual(t(history.title), '設定履歴');
assert.strictEqual(t(history.rows()[0].label), '手動で変更した項目のみ');
assert(t(history.rows()[1].label).endsWith('手動:  夜間は照度を下げる: オフ > オン'));
assert.strictEqual(t(history.rows()[1].value), 'この変更の前に戻す');
history.focus = 1;
history.choose();
assert.strictEqual(t(history.rows()[1].value), 'もう一度押すと復元');
assert.strictEqual(t(kitRows({ panic: { on: false }, saved: () => historySettings }).rows()[0].value()), '保存済み：1 件');
const text = t('Change interior ambient light colours while parked');
const atlas = fonts.get('bold', 26, text);
assert.strictEqual(atlas.family, 'cjk');
assert(Array.from(text).every((ch) => atlas.glyphs[ch.codePointAt(0)]));
const cv = new Canvas(700, 100), rec = new Recorder(700, 100);
const opt = { align: 'center', font: 'bold' };

for (let i = 1; i <= 12; i++) assert.strictEqual(t('Stock colour ' + i), '純正色 ' + i);
for (const label of [
    'Select a stock colour', 'Select P and stop the car', 'Colour could not be sent',
    'Stock colours are unavailable', 'Checking stock colours', 'Applying colour...',
]) {
    assert.notStrictEqual(t(label), label);
    assert(Array.from(t(label)).every(ch => atlas.glyphs[ch.codePointAt(0)]), label);
}

const kinsoku = '照明［設定］はオート、チェック（小さいゃ）。';
for (const width of [4, 5, 6]) {
    const measure = (s) => Array.from(s).length;
    const wrapped = wrapJapanese(kinsoku, width, measure);
    assert.strictEqual(wrapped.join(''), kinsoku);
    for (const line of wrapped) {
        assert(measure(line) <= width && !/^[ー。、）」］っゃゅょャュョッ]/.test(line) && !/[（［「]$/.test(line), line);
    }
    const short = wrapJapanese(kinsoku, width, measure, 2);
    assert(short.length === 2 && short[1].endsWith('…') && measure(short[1]) <= width);
}
assert.strictEqual(cv.text(text, 350, 44, 16, '#fff', opt), rec.text(text, 350, 44, 16, '#fff', opt));
assert.strictEqual(cv.textWidth(text, 16, opt), rec.textWidth(text, 16, opt));
const lines = wrapJapanese(text, 190, (line) => cv.textWidth(line, 16, opt));
assert(lines.length > 1 && lines.join('') === text && lines.every((line) => cv.textWidth(line, 16, opt) <= 190));
const out = new Canvas(700, 100);
play(rec.words(), out);
const ink = (c) => c.d.reduce((sum, v, i) => sum + (i % 4 === 3 ? v : 0), 0);
assert(ink(cv) > 1000 && Math.abs(ink(out) / ink(cv) - 1) < 0.01, 'recorded text must rasterise');
assert(atlasList.some((a) => a.f.family === 'cjk'));
console.log('PASS: fixed Japanese locale, parked-only status copy, composed strings, and canvas/recorder parity');
