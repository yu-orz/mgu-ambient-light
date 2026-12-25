'use strict';
const assert = require('assert');
const EventEmitter = require('events');
const Module = require('module');
const { Ambient, FRESH_MS } = require('../../apps/ambient_config_ja/ambient');
const { bindForeground } = require('../../apps/ambient_config_ja/foreground');
const { onAvailable } = require('../runtime/signals');

const gear = 'statusGearboxDrive', speed = 'statusCarSpeed2', colour = 'statusAmbientLightInteriorColour';
const flush = () => new Promise(resolve => setImmediate(resolve));

function rig() {
    let time = 0, reads = 0, insideAction = false;
    const writes = [], components = {};
    const app = new EventEmitter(), rhmi = app.rhmiApplication = new EventEmitter();
    const page = components.MAIN = Object.assign(new EventEmitter(), { getId: () => 42 });
    const rows = ['COLOUR_1', 'COLOUR_2', 'COLOUR_3'].map((name, i) => {
        components[name] = new EventEmitter();
        return [name, i + 1];
    });
    rhmi.getByName = name => components[name];
    const ui = {
        rhmi, comp: name => components[name],
        // All these non-raw signals would let the previous code pass.
        isVisible: () => true, hasFocus: () => true,
        onClick: () => { throw new Error('kit onClick defers the action'); },
    };
    const fields = {
        [gear]: { statusActualStageDrive: 'P' }, [speed]: { speedVehicleCentreOfGravity: 0 },
        [colour]: { statusMenuAmbientePanoramicRoofInteriorLighting: 'FARBAUSWAHL_1' },
    };
    const proxies = {};
    for (const field of Object.keys(fields)) {
        const p = proxies[field] = {
            value: fields[field], available: true, defer: null,
            isAvailable: () => p.available,
            getValue: (f, ms) => { assert.strictEqual(f, field); assert.strictEqual(ms, 500); reads++; return Promise.resolve(p.defer || p.value); },
        };
    }
    proxies[colour].setValue = (method, args, timeout) => {
        assert(insideAction, 'setter must be called inline by the raw component handler');
        writes.push({ method, args, timeout });
        return proxies[colour].response || Promise.resolve();
    };
    const signals = {
        proxy: iface => Promise.resolve(proxies[{
            'de.bmw.infrastructure.VehicleInformation': gear, 'de.bmw.infotainment.vehicle.Vehicle2': speed,
            'de.bmw.infotainment.misc.ComfortFunctionIuK': colour,
        }[iface]]),
        on(p, f, fn) { p.notify = fn; },
        onAvailable(p, fn, strict) { assert.strictEqual(strict, true); p.offer = fn; fn(p.available); },
        set() { throw new Error('queued setter used'); },
        call() { throw new Error('diagnostic method used'); },
    };
    const log = { warn() {} };
    const ambient = new Ambient({
        signals, log, foreground: () => hmi.active(), revokeIntent: () => hmi.revokeIntent(), now: () => time,
    });
    const hmi = bindForeground(app, ui, rows, () => ambient.invalidate(), () => ambient.hasProof(), n => ambient.choose(n));
    const focus = (n, v = true) => components['COLOUR_' + n].emit('focus', { value: v });
    function action(n, ev) {
        if (arguments.length === 1) ev = { row: 0 };
        insideAction = true;
        try { components['COLOUR_' + n].emit('action', ev); }
        finally { insideAction = false; }
    }
    const show = () => {
        page.emit('visible', { visible: true });
        rhmi.emit('applicationStackChanged', { ROOT_APP: [42] });
        page.emit('focus', { focus: true });
    };
    const setup = async () => { show(); await ambient.start(); await ambient.refresh(); };
    return { app, ui, log, signals, rhmi, page, proxies, ambient, writes, status: () => ambient.status(), focus, action, show, setup,
        advance: ms => { time += ms; }, reads: () => reads };
}

async function run() {
    {
        const offers = [];
        const proxy = { subscribeToAvailability: fn => fn(undefined), isAvailable: () => true };
        await onAvailable(proxy, up => offers.push(up), true);
        assert.deepStrictEqual(offers, [false], 'unknown event must beat the initial getter');
        proxy.subscribeToAvailability = () => { throw new Error('notification unavailable'); };
        let error;
        try { await onAvailable(proxy, up => offers.push(up), true); }
        catch (e) { error = e; }
        assert.strictEqual(error && error.message, 'notification unavailable');
        assert.deepStrictEqual(offers, [false]);
    }
    {
        const r = rig();
        await r.ambient.start(); await r.ambient.refresh();
        r.focus(2); r.action(2);
        assert.strictEqual(r.ambient.started, false);
        assert.strictEqual(r.reads(), 0);
        r.show();
        await r.ambient.start();
        r.focus(2); r.action(2);                 // No park snapshot yet.
        await r.ambient.refresh();
        r.action(2);                             // Delayed duplicate is not a new click.
        assert.strictEqual(r.writes.length, 0);
        r.focus(3); r.focus(2); r.action(2);      // Deliberate re-selection.
        assert.strictEqual(r.writes.length, 1);
        const write = r.writes[0];
        assert.strictEqual(write.method, 'ambientLightInteriorColour');
        assert.strictEqual(write.args.controlMenuAmbientePanoramicRoofInteriorLighting, 'FARBAUSWAHL_2');
        assert.strictEqual(write.args.controlBrightnessValueBrightnessOffsetAmbientePanoramicRoofInteriorLighting, 255);
        assert.strictEqual(write.args.controlDynamicInteriorLighting, 'SIGNAL_UNBEFUELLT');
        r.page.emit('focus', { focus: false });
        await flush();
        assert.strictEqual(r.status(), 'Open this page to select a colour');
        assert.strictEqual(r.writes.length, 1);
    }
    const loss = [
        r => r.page.emit('visible', { visible: false }),
        r => r.page.emit('visible', {}),
        r => r.page.emit('focus', { focus: false }),
        r => r.page.emit('focus', {}),
        r => r.rhmi.emit('applicationStackChanged', { ROOT_APP: [42, 43] }),
        r => r.rhmi.emit('applicationStackChanged', { OTHER_APP: [42] }),
        r => r.rhmi.emit('applicationStackChanged', null),
        r => { r.app.rhmiApplication = new EventEmitter(); },
        r => r.app.emit('entryPointExecute'),
        r => r.app.emit('shutdown'),
        r => r.proxies[gear].notify({ statusActualStageDrive: 'D' }),
        r => r.proxies[gear].notify(null),
        r => r.proxies[speed].notify({ speedVehicleCentreOfGravity: 1 }),
        r => r.proxies[speed].notify({ speedVehicleCentreOfGravity: '0' }),
        r => { r.proxies[gear].offer(false); r.proxies[gear].offer(true); },
        r => { r.proxies[colour].available = undefined; },
        r => r.advance(FRESH_MS),
        r => { r.ambient.paused = true; r.ambient.revoke(); },
    ];
    for (const revoke of loss) {
        const r = rig();
        await r.setup();
        r.focus(2);
        revoke(r);
        r.action(2);
        await flush();
        assert.strictEqual(r.writes.length, 0, revoke.toString());
    }
    const recoveries = [
        ...[gear, speed, colour].map(field => r => {
            const p = r.proxies[field];
            p.available = false; p.offer(false);
            p.available = true; p.offer(true);
        }),
        async r => {
            const p = r.proxies[gear];
            p.available = undefined;
            await r.ambient.refresh(); // Observer sees a negative availability sample even without a callback.
            p.available = true;
        },
        r => {
            const p = r.proxies[gear];
            p.notify({ statusActualStageDrive: 'D' });
            p.notify({ statusActualStageDrive: 'P' });
        },
        async r => {
            const p = r.proxies[speed], original = p.value;
            p.value = { speedVehicleCentreOfGravity: 2 };
            r.advance(400);
            await r.ambient.refresh();
            p.value = original;
        },
        r => r.advance(FRESH_MS),
    ];
    for (const recover of recoveries) {
        const r = rig();
        await r.setup();
        r.focus(2);
        await recover(r);
        await r.ambient.refresh();
        assert(r.ambient.canChoose(), 'parked proof recovered');
        r.action(2);
        assert.strictEqual(r.writes.length, 0, 'reading recovery must not recreate the old row intent');
        r.focus(2, false); r.focus(2); r.action(2);
        assert.strictEqual(r.writes.length, 1, 'a fresh button event after re-selection works');
    }
    const malformed = [undefined, null, [], Object.assign([], { row: 0 }), {}, { row: 1 }, { row: '0' },
        { row: 0, spawnId: undefined }, { row: 0, context: {} }, { row: 0, componentId: 43 }, Object.create({ row: 0 }),
        { get row() { throw new Error('payload getter must not run'); } }];
    for (const ev of malformed) {
        const r = rig();
        await r.setup();
        r.focus(2); r.action(2, ev); r.action(2);
        assert.strictEqual(r.writes.length, 0, 'malformed event also consumes the previous intent');
    }
    {
        const r = rig();
        await r.setup();
        r.focus(2); r.action(3);
        assert.strictEqual(r.writes.length, 0);
        r.proxies[gear].offer(true); // A repeat of the same positive offer is not a reconnect.
        r.proxies[colour].notify(r.proxies[colour].value);
        r.advance(400);
        const poll = r.ambient.refresh();
        r.focus(3); // Last good proof remains fresh during an ordinary poll.
        await poll;
        r.action(3);
        assert.strictEqual(r.writes.length, 1);
    }
    {
        const r = rig();
        await r.setup();
        for (let i = 0; i < 3; i++) {
            r.advance(500);
            const poll = r.ambient.refresh();
            r.focus(2, false); r.focus(2);
            assert.strictEqual(r.ambient.canChoose(), false, 'a refresh is still in flight');
            assert.strictEqual(r.status(), 'Select a stock colour', 'fresh proof keeps the parked status during a refresh');
            r.action(2);
            assert.strictEqual(r.writes.length, 0);
            await poll;
            assert.strictEqual(r.status(), 'Select a stock colour');
            r.action(2);
            assert.strictEqual(r.writes.length, 0, 'the blocked action was not queued or rearmed');
        }
        r.advance(FRESH_MS);
        assert.strictEqual(r.status(), 'Select P and stop the car', 'expired proof still prompts the user');
    }
    {
        const r = rig();
        await r.setup();
        r.focus(2);
        const p = r.proxies[gear];
        p.offer(false); p.offer(true);
        r.focus(3); // Focus while evidence is still missing cannot arm for later.
        await r.ambient.refresh();
        r.action(3);
        assert.strictEqual(r.writes.length, 0);
        r.focus(3, false); r.focus(3);
        const getByName = r.rhmi.getByName, replacement = new EventEmitter();
        r.rhmi.getByName = name => name === 'COLOUR_3' ? replacement : getByName(name);
        r.action(3);
        assert.strictEqual(r.writes.length, 0, 'a detached native component cannot select a colour');
        r.focus(2); r.action(2);
        assert.strictEqual(r.writes.length, 1);
    }
    {
        const r = rig();
        await r.setup();
        r.page.emit('focus', {});
        r.rhmi.emit('applicationStackChanged', { ROOT_APP: [42] }); // Can't infer focus from stack
        await r.ambient.refresh();
        r.focus(2); r.action(2);
        assert.strictEqual(r.writes.length, 0);
        r.page.emit('focus', { focus: true });
        await r.ambient.refresh();
        r.action(2); // No focus on button in this view epoch.
        assert.strictEqual(r.writes.length, 0);
        r.focus(2); r.action(2, { spawnId: 1 });
        assert.strictEqual(r.writes.length, 0);
        r.focus(1); r.action(1); // Current colour is a no-op.
        assert.strictEqual(r.writes.length, 0);
        r.focus(2); r.action(2);
        assert.strictEqual(r.writes.length, 1);
        await flush(); await r.ambient.refresh(); r.advance(500);
        r.focus(3); r.action(3);                // Too soon; no delayed write.
        r.advance(1500); await r.ambient.refresh(); await flush();
        r.action(3);
        assert.strictEqual(r.writes.length, 1);
        r.focus(2); r.focus(3); r.action(3);
        assert.strictEqual(r.writes.length, 2);
    }
    {
        const r = rig();
        r.show(); await r.ambient.start();
        let finish;
        const p = r.proxies[gear];
        p.defer = new Promise(resolve => { finish = resolve; });
        const check = r.ambient.refresh();
        const count = r.reads();
        await r.ambient.refresh();
        assert.strictEqual(r.reads(), count, 'no overlapping refresh while the SDK getter is pending');
        r.focus(2); r.action(2);
        r.page.emit('visible', { visible: false });
        r.show();
        finish({ statusActualStageDrive: 1 });
        await check;
        p.defer = null;
        assert.strictEqual(r.ambient.canChoose(), false);
        await r.ambient.refresh();
        r.action(2); // Event from before transition arrived after fresh reads.
        assert.strictEqual(r.writes.length, 0);
        r.focus(2); r.action(2);
        assert.strictEqual(r.writes.length, 1);
    }
    {
        const r = rig();
        await r.setup();
        r.proxies[colour].response = Promise.reject(new Error('setter refused'));
        r.focus(2); r.action(2);
        await flush();
        assert.strictEqual(r.status(), 'Colour could not be sent');
        r.advance(2000); await r.ambient.refresh(); await flush();
        assert.strictEqual(r.writes.length, 1);
    }
    let implementation;
    const orig = Module._load;
    try {
        Module._load = function (name) {
            if (name === './kit/mgu') return { run: defs => { implementation = defs; } };
            if (name === './kit/i18n') return { t: x => x };
            return orig.apply(this, arguments);
        };
        require('../../apps/ambient_config_ja/main');
    } finally { Module._load = orig; }
    assert(implementation);
    assert.strictEqual(implementation.background(), undefined);
    {
        const r = rig(), text = [];
        r.ui.text = (name, value) => text.push([name, value]);
        let tick;
        const setInterval = global.setInterval;
        try {
            global.setInterval = fn => { tick = fn; return { unref() {} }; };
            implementation.start(r);
        } finally { global.setInterval = setInterval; }
        tick();
        assert.strictEqual(r.reads(), 0);
        r.show();
        tick(); await flush(); // Native providers attached.
        tick(); await flush(); // P, speed and colour prefetched.
        tick(); await flush(); // Status label published.
        assert(text.some(([name, line]) => name === 'STATUS' && line === 'Select a stock colour'));
        r.focus(2); r.action(2);
        assert.strictEqual(r.writes.length, 1);
        r.app.emit('shutdown');
        r.focus(3); r.action(3);
        assert.strictEqual(r.writes.length, 1);
    }
    console.log(`PASS: wired inline stock setter, ${loss.length} loss cases, ${recoveries.length} recoveries, ${malformed.length} malformed payloads`);
}
run().catch(e => { console.error(e); process.exitCode = 1; });
