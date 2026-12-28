'use strict';
// Built app + real display/input routing. Only the renderer and vehicle services are simulated.
const assert = require('assert');
const path = require('path');
const EventEmitter = require('events');
const { headUnit } = require('./hu-stub');
const fs = require('fs');
const root = path.resolve(__dirname, '../..');
const stage = path.resolve(process.argv[2] || path.join(root, 'dist/ambient_config_ja'));
if (!process.argv[2]) {
    require('child_process').execFileSync(process.env.MGU_TEST_PYTHON || (process.platform === 'win32' ? 'python' : 'python3'),
        [path.join(__dirname, 'build.py'), 'ambient_config_ja', '--preview-only'], { cwd: root, stdio: 'inherit' });
}
const dataDir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'ambient-ui-'));
process.on('exit', () => fs.rmSync(dataDir, { recursive: true, force: true }));
const { Control, DEFAULT_LOOK } = require(path.join(stage, 'source/javascript/control'));
process.env.MGU_RENDERER = 'software';
const hu = headUnit(stage, { dataDir, fresh: true, image: async () => {} });
const d = hu.display;
const lights = Object.assign(new EventEmitter(), { state: 'car', lights: [], show() {} });
const ambient = Object.assign(new EventEmitter(), { slot: () => null, modes: () => ['sport', 'comfort', 'eco'] });
const control = new Control({ lights, ambient, settings: hu.settings });
hu.ctx.background = { lights, ambient, control, others: new EventEmitter() };
const target = (key) => {
    const q = d.pageTargets.find((v) => v.key === key);
    assert(q, 'missing target ' + key);
    return q;
};
const tap = (key) => {
    const q = target(key);
    for (const phase of [1, 3]) d._touch(phase, q.x + q.w / 2, q.y + q.h / 2);
};
async function test() {
    hu.start();
    const { BTN_NEXT: next, BTN_PREV: prev, BTN_OK: ok, BTN_PAGE: tab } = hu.handlers;
    assert.deepStrictEqual(d.buttons().map((b) => b.label), ['前へ', '次へ', 'OK', '次のタブ', '設定']);
    assert.deepStrictEqual(d.pageTargets.slice(0, 3).map((q) => q.key), ['part-all', 'part-upper', 'part-lower']);
    assert.strictEqual(d.pageTargets.filter((q) => q.key.startsWith('colour-')).length, 10);
    await next(); await ok(); // upper
    assert(!control.on(), 'selecting a zone must not write a colour');
    await next(); await next(); await next(); await next(); await ok(); // minus
    assert.strictEqual(control.look().upper.bright, 70);
    await next(); await next(); await ok(); // red
    assert.deepStrictEqual(control.look().upper.rgb, [255, 0, 0]);
    assert.deepStrictEqual(control.look().lower, DEFAULT_LOOK.lower);
    await prev(); await ok();
    assert.strictEqual(control.look().upper.bright, 80);
    // A different panel replaces the car view if detection fails. Keep the zone and focus.
    lights.state = 'none'; lights.emit('change'); await hu.loopFn();
    target('again');
    await ok();
    assert.strictEqual(control.look().upper.bright, 90);
    lights.state = 'car'; lights.emit('change'); await hu.loopFn();
    await prev(); await ok();
    assert.strictEqual(control.look().upper.bright, 80);
    await tab(); target('k-solid'); target('sp-2');
    await tab(); target('sport-any');
    await tab(); target('fav-5');
    await tab(); target('part-all');

    // Attach a touch renderer after the first frame. Standard keeps the HMI bar.
    hu.ui.isVisible = (name) => name === 'MAIN';
    d.gpu = { ready: true, native: true, touch: true, screen: { w: 1920, h: 720 },
        place() {}, grab() {}, claim() {}, frame() {} };
    hu.settings.set('layout', 'standard');
    d._place();
    await hu.loopFn();
    assert(!d.own() && d.barNavigation);
    tap('part-lower'); tap('colour-Blue'); tap('b+');
    assert.deepStrictEqual(control.look().lower, { rgb: [0, 70, 255], bright: 90 });
    assert.deepStrictEqual(control.look().upper, { rgb: [255, 0, 0], bright: 80 });

    // A bar press after a tap must act on the highlighted control, even after a redraw.
    await ok();
    assert.strictEqual(control.look().lower.bright, 100);
    await prev(); await ok();
    assert.strictEqual(control.look().lower.bright, 90);
    tap('h+');
    assert.notDeepStrictEqual(control.look().lower.rgb, [0, 70, 255]);
    assert.deepStrictEqual(control.look().upper.rgb, [255, 0, 0]);
    d._touch(1, 290, 125); d._touch(3, 290, 125);
    assert.deepStrictEqual(control.look().lower.rgb, [255, 0, 0]);
    tap('colour-Blue');

    hu.settings.set('layout', 'full');
    d._place();
    await hu.loopFn();
    assert(d.own() && !d.barNavigation);
    assert.deepStrictEqual(d.buttons(), []);
    let counter = 0;
    const knob = (delta, press) => d._ccu({ frontRotaryEncoderOperation: counter += delta,
        frontRotaryEncoderPushButton: press, frontRotaryEncoderDeflection: 0 });
    knob(0, 0); knob(1, 0);
    const select = (key) => {
        const keys = d._ring().map((q) => q.k);
        target(key);
        knob(keys.indexOf('tgt:' + key) - keys.indexOf(d.focusKey), 0);
        assert.strictEqual(d.focusKey, 'tgt:' + key);
        knob(0, 1); knob(0, 0);
    };
    select('part-upper'); select('colour-White'); select('b-');
    assert.deepStrictEqual(control.look().upper, { rgb: [255, 255, 255], bright: 70 });
    assert.strictEqual(control.look().lower.bright, 90);
    tap('part-all');
    d._touch(1, 425, 260); d._touch(2, 360, 145); d._touch(3, 290, 125);
    d._touch(1, 655, 352); d._touch(3, 655, 352);
    assert.deepStrictEqual(control.look().upper, { rgb: [255, 0, 0], bright: 50 });
    assert.deepStrictEqual(control.look().lower, control.look().upper);
    // Losing the renderer must restore bar navigation on the next frame.
    d.gpu.ready = false;
    d._lost();
    await hu.loopFn();
    assert(d.barNavigation);
    await next(); await ok();
    for (let i = 0; i < 4; i++) await next();
    await ok();
    assert.strictEqual(control.look().upper.bright, 40);
    assert.strictEqual(control.look().lower.bright, 50);
    console.log('PASS: HMI bar, tabs, layout changes, knob, touch, colour and brightness by zone');
}
// The app normally keeps its background timers alive for the life of the head unit.
test().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
