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
assert.strictEqual(t('Upper: Red, 80%'), '上側：赤、80%');
assert.strictEqual(t('Page 2 of 5'), '2 ／ 5 ページ');
assert.strictEqual(t('Size: Medium'), 'サイズ：中');
assert.strictEqual(t('手動：夜間は照度を下げる：オフ > オン (+2 more)'), '手動：夜間は照度を下げる：オフ > オン（他 2 件）');
assert.strictEqual(t('Hold 0.5 s'), '0.5 秒長押し');
assert.strictEqual(t('Sport Plus / XtraBoost'), 'Sport Plus / XtraBoost');
assert.strictEqual(t('50 ms'), '50 ms');
assert.strictEqual(plural(1, 'item', 'items'), '件');
assert.strictEqual(plural(3, 'item', 'items'), '件');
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
for (const label of ['Turn glow', 'Door red', 'Hazard red']) {
    assert(cv.textWidth(label, 40 * 0.42, { font: 'bold', spacing: 0.3 }) < 128, label);
}
assert.strictEqual(cv.text(text, 350, 44, 16, '#fff', opt), rec.text(text, 350, 44, 16, '#fff', opt));
assert.strictEqual(cv.textWidth(text, 16, opt), rec.textWidth(text, 16, opt));
const lines = wrapJapanese(text, 510, (line) => cv.textWidth(line, 16, opt));
assert(lines.length > 1 && lines.join('') === text && lines.every((line) => cv.textWidth(line, 16, opt) <= 510));
const out = new Canvas(700, 100);
play(rec.words(), out);
const ink = (c) => c.d.reduce((sum, v, i) => sum + (i % 4 === 3 ? v : 0), 0);
assert(ink(cv) > 1000 && Math.abs(ink(out) / ink(cv) - 1) < 0.01, 'recorded text must rasterise');
assert(atlasList.some((a) => a.f.family === 'cjk'));
console.log('PASS: fixed Japanese locale, complete safety copy, composed strings, and canvas/recorder parity');
