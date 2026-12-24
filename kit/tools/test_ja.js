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
const { t, plural, getLanguage, followsHmi, wrapJapanese, dict } = require(path.join(kit, 'i18n'));
const fonts = require(path.join(kit, 'fonts'));
const { Canvas } = require(path.join(kit, 'canvas'));
const { Recorder, play, atlasList } = require(path.join(kit, 'record'));
const { historySheet, kitRows } = require(path.join(kit, 'kitpages'));
const scenes = require(path.join(kit, '../scenes'));
const presets = require(path.join(kit, '../presets'));

assert.strictEqual(getLanguage(), 'ja');
assert.strictEqual(followsHmi, false);
assert.strictEqual(t('Ambient config'), 'アンビエントライト');
assert.strictEqual(t('Only for use on private property.'), '私有地でのみ使用してください。');
assert.strictEqual(t('Flashing headlights on public roads is illegal and dangerous to other drivers.'),
    '公道でヘッドライトを点滅させることは違法で、他の運転者を危険にさらします。');
assert.strictEqual(t('Only for use on private property, parked. Driving without headlights is illegal and dangerous.'),
    '私有地で停車中にのみ使用してください。ヘッドライトを消したまま走行することは違法で危険です。');
assert.strictEqual(t('Parked only, 30 s at most a press.'), '停車中のみ。1 回につき最長 30 秒です。');
assert.strictEqual(t('the lights have flashed 2 min in the last 10 min; rest 3 min'),
    '直近 10 分間のうち 2 分間、ライトが点滅しました。あと 3 分間はライトを休ませてください。');
assert.strictEqual(t('Strobe stopped: the headlights got hot (90 °C)'),
    'ヘッドライトが高温になったためストローブを停止しました（90 °C）。');
assert.strictEqual(t('Not now: the car standing still (stealth): no'), '現在は利用不可：ステルスは停車中のみ使用できます');
assert.strictEqual(t('Not now: the learn is running'), '現在は利用不可：ハイビームを学習中です');
assert.strictEqual(t('Upper: Red, 80%'), '上側：赤、80%');
assert.strictEqual(t('Page 2 of 5'), '2 ／ 5 ページ');
assert.strictEqual(t('Size: Medium'), 'サイズ：中');
assert.strictEqual(t('手動：夜間は照度を下げる：オフ > オン (+2 more)'), '手動：夜間は照度を下げる：オフ > オン（他 2 件）');
assert.strictEqual(t('Hold 0.5 s'), '0.5秒保持');
assert.strictEqual(t('Hold on'), 'Hold on');
assert.strictEqual(t('Lamps'), 'Lamps');
assert.strictEqual(t('Strobe stopped'), 'ストローブを停止しました');
assert.strictEqual(t('STOPPED BY STOP ALL (from x)'), '一括停止中 (from x)');
assert.strictEqual(t('STOPPED BY STOP ALL  (from x)'), '一括停止中（x から操作）');
assert.strictEqual(t('Sport Plus / XtraBoost'), 'Sport Plus / XtraBoost');
assert.strictEqual(t('50 ms'), '50 ms');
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
for (const pulls of [2, 3, 4, 5]) for (const hold of [0.5, 1, 2]) {
    const english = `Lever start: flash the high beam ${pulls} times quickly while parked to start it. Hold the stalk on ${hold} s to stop it.`;
    assert.strictEqual(t(english), `停車中にハイビームを素早く ${pulls} 回点滅させると開始。レバーを ${hold} 秒間保持すると停止します。`);
    assert(new Canvas(0, 0).textWidth(english, 16) < 716, 'lever instructions must fit the left panel');
}

const text = t('Flashing headlights on public roads is illegal and dangerous to other drivers.');
const atlas = fonts.get('bold', 26, text);
assert.strictEqual(atlas.family, 'cjk');
assert(Array.from(text).every((ch) => atlas.glyphs[ch.codePointAt(0)]));
const cv = new Canvas(700, 100), rec = new Recorder(700, 100);
const opt = { align: 'center', font: 'bold' };

// Fixed-width controls in main.js and seqview.js, all data-driven choices
// and both sides of conditional labels. G.button translates before drawing
// and uses its bold 42%-of-height face and 0.3px tracking.
const labels = [
    [56, 48, '<', '>'], [64, 44, '-', '+'], [176, 46, 'Whole car', 'Upper lights', 'Lower lights', 'White'],
    [268, 48, 'Original colour', 'Save favourite', 'Look again', 'Done'],
    [120, 50, ...Array.from({ length: 12 }, (_, i) => String(i + 1))],
    [220, 50, ...Object.values(scenes.NAMES)],
    [Math.floor(436 / 3), 48, 'Slow', 'Normal', 'Fast'],
    [128, 40, 'Turn glow', 'Door red', 'Hazard red'],
    [400, 48, 'Turn signal glow'], [194, 48, 'Open door red', 'Hazard red'],
    [250, 48, 'Choose colour', 'Original colour', ...Object.values(scenes.NAMES)],
    [116, 44, 'Delete', 'Confirm'],
    [220, 42, 'Lever start: On', 'Lever start: Off', 'Learn high beam', 'Stop', ...[50, 60, 80, 100, 150].map((n) => n + ' ms')],
    [112, 42, 'L R', 'L R Both', 'L Both R', '1 flash', '2 flashes', '3 flashes', '4 flashes',
        ...[50, 60, 80, 100, 150].map((n) => n + ' ms')],
    [104, 42, 'Sharp', 'Even', 'Short gap'], [224, 42, 'All lights', 'High beam'],
    [140, 42, 'Police', 'Strobe', 'In turn'], [86, 48, 'Max', '4', '3', '2', '1'], [140, 48, 'Fast', 'Normal', 'Slow'],
    [106, 42, ...[2, 3, 4, 5].map((n) => n + ' flashes'), ...[0.5, 1, 2].map((n) => 'Hold ' + n + ' s')],
    [220, 48, 'Stop', 'Start strobe', 'Start show', 'Confirm'],
    [220, 44, 'Effect', ...presets.EFFECTS.map((e) => 'Effect: ' + e[1])],
    [186, 50, 'Play', 'Stop', 'Confirm', ...[200, 250, 300, 400, 500].map((n) => n + ' ms')],
    [186, 56, '1 min', '5 min', '10 min'], [180, 56, 'Start', 'Stop', 'Confirm'],
];
for (const [w, h, ...choices] of labels) for (const label of choices) {
    const text = t(label);
    const width = cv.textWidth(text, h * 0.42, { font: 'bold', spacing: 0.3, literal: true });
    assert(width <= w - 12, `${label} → ${text}: ${width.toFixed(1)}px in ${w}px button`);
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
const lines = wrapJapanese(text, 510, (line) => cv.textWidth(line, 16, opt));
assert(lines.length > 1 && lines.join('') === text && lines.every((line) => cv.textWidth(line, 16, opt) <= 510));
const comfort = Object.keys(dict).find((key) => key.startsWith("IterioDev's Comfort tool has its ambient colour on"));
assert(comfort);
assert(wrapJapanese(t(comfort), 410, (line) => cv.textWidth(line, 18, { literal: true })).length <= 5,
    'the full Japanese Comfort warning must fit above the Animations toggles');
const out = new Canvas(700, 100);
play(rec.words(), out);
const ink = (c) => c.d.reduce((sum, v, i) => sum + (i % 4 === 3 ? v : 0), 0);
assert(ink(cv) > 1000 && Math.abs(ink(out) / ink(cv) - 1) < 0.01, 'recorded text must rasterise');
assert(atlasList.some((a) => a.f.family === 'cjk'));
console.log('PASS: fixed Japanese locale, complete safety copy, composed strings, and canvas/recorder parity');
