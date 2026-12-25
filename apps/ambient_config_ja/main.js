'use strict';

const mgu = require('./kit/mgu');
const { t } = require('./kit/i18n');
const { Ambient, SLOTS } = require('./ambient');
const { bindForeground } = require('./foreground');

const colours = Array.from({ length: SLOTS }, (_, i) => ['COLOUR_' + (i + 1), i + 1]);

mgu.run({
    // CONFIG_STATE autostart: no screen opens and no lighting state is restored.
    background() {},
    start({ app, ui, signals, log, onPanic }) {
        const ambient = new Ambient({
            signals, log, foreground: () => hmi.active(), revokeIntent: () => hmi.revokeIntent(),
        });
        const hmi = bindForeground(app, ui, colours, () => ambient.invalidate(),
            () => ambient.hasProof(), n => ambient.choose(n));
        if (onPanic) onPanic(on => { ambient.paused = on !== false; ambient.revoke(); });
        if (!app || !app.on) return;
        let last = null, pending = false;
        const timer = setInterval(() => {
            if (!hmi.active()) { last = null; return; }
            if (!ambient.started) ambient.start();
            ambient.refresh();
            const status = ambient.status();
            if (pending || status === last) return;
            last = status;
            pending = true;
            Promise.resolve().then(() => hmi.active() && ui.text('STATUS', t(status)))
                .catch(e => { last = null; log.warn('ambient status: ' + e); })
                .then(() => { pending = false; });
        }, 250);
        if (timer.unref) timer.unref();
        app.on('shutdown', () => clearInterval(timer));
    },
});
