'use strict';

const COLOUR = 'statusAmbientLightInteriorColour';
const SETTER = 'ambientLightInteriorColour';
const READ_MS = 500, FRESH_MS = 750, RECHECK_MS = 400, WRITE_MS = 1000, GAP_MS = 1500;
const SLOTS = 12;
const SOURCES = [
    ['de.bmw.infrastructure.VehicleInformation', 'statusGearboxDrive',
        v => !!v && (v.statusActualStageDrive === 'P' || v.statusActualStageDrive === 1)],
    ['de.bmw.infotainment.vehicle.Vehicle2', 'statusCarSpeed2',
        v => !!v && v.speedVehicleCentreOfGravity === 0],
    ['de.bmw.infotainment.misc.ComfortFunctionIuK', COLOUR, v => slotOf(v) !== null],
];

function slotOf(v) {
    const value = v && v.statusMenuAmbientePanoramicRoofInteriorLighting;
    const match = typeof value === 'string' && /^FARBAUSWAHL_(\d+)$/.exec(value);
    const n = match ? Number(match[1]) : value;
    return Number.isInteger(n) && n >= 1 && n <= SLOTS ? n : null;
}

// Upstream 22643d8's single standard colour-slot setter, not the LIN RGB
// path. Everything except the colour slot stays at OEM "not filled".
function request(n) {
    const unset = 'SIGNAL_UNBEFUELLT';
    return {
        controlMenuAmbientePanoramicRoofInteriorLighting: 'FARBAUSWAHL_' + n,
        controlModeAmbientePanoramicRoofInteriorLighting: unset,
        controlDynamicInteriorLighting: unset,
        controlDynamicAmbienteInteriorLighting: unset,
        controlHueInteriorLighting: 4095,
        controlHueValueLayer1IndividualGroup: 255,
        controlHueValueLayer2IndividualGroup: 255,
        controlHueValueLayer3IndividualGroup: 255,
        controlBrightnessValueBrightnessOffsetAmbientePanoramicRoofInteriorLighting: 255,
    };
}

function monotonic() {
    const time = process.hrtime();
    return time[0] * 1000 + time[1] / 1e6;
}

class Ambient {
    constructor({ signals, log, foreground, revokeIntent, now }) {
        this.signals = signals;
        this.log = log;
        this.foreground = foreground;
        this.revokeIntent = revokeIntent;
        this.now = now || monotonic;
        this.sources = SOURCES.map(([iface, field, valid]) =>
            ({ iface, field, valid, p: null, ready: false, offered: null, online: false, veto: false }));
        this.epoch = 0;
        this.started = this.paused = this.reading = this.writing = false;
        this.settingUp = false;
        this.last = -Infinity;
        this.evidence = this.result = null;
    }

    invalidate() {
        this.epoch++;
        this.evidence = this.result = null;
    }

    revoke() {
        this.invalidate();
        this.revokeIntent();
    }

    async start() {
        if (this.started || !this.foreground() || this.paused) return;
        this.started = true;
        this.settingUp = true;
        await Promise.all(this.sources.map(async s => {
            try {
                const p = s.p = await this.signals.proxy(s.iface, '1');
                // Strict mode: one instant availability sample is not a substitute
                // for subscribing to provider loss/reconnect.
                await this.signals.onAvailable(p, up => {
                    const offered = up === true;
                    if (s.offered !== offered) {
                        s.offered = offered;
                        s.online = false;
                        s.veto = false;
                        this.revoke();
                    }
                }, true);
                await this.signals.on(p, s.field, v => {
                    const veto = !s.valid(v);
                    const changed = s.veto !== veto;
                    s.veto = veto;
                    if (veto || changed) this.revoke();
                    else if (s.field === COLOUR) {
                        this.epoch++; // Do not let an in-flight getter overwrite this slot.
                        if (this.evidence) this.evidence.current = slotOf(v);
                    }
                }, this.log);
                s.ready = true;
            } catch (e) { this.log.warn('ambient provider: ' + s.iface + ': ' + e); }
        }));
        this.settingUp = false;
    }

    up(s) {
        let online = false;
        try { online = s.ready && s.offered === true && s.p.isAvailable() === true; }
        catch (e) { /* No positive availability evidence. */ }
        if (s.online && !online) this.revoke();
        s.online = online;
        return online;
    }

    fresh(at) {
        if (this.evidence && at - this.evidence.at >= FRESH_MS) this.revoke();
        return this.evidence;
    }

    hasProof() {
        return this.foreground() && !this.paused
            && this.sources.every(s => this.up(s) && !s.veto) && !!this.fresh(this.now());
    }

    async refresh() {
        if (!this.foreground() || this.paused || !this.sources.every(s => this.up(s) && !s.veto)) return;
        const proof = this.fresh(this.now());
        if (this.reading || this.writing || (proof && this.now() - proof.at < RECHECK_MS)) return;
        const epoch = this.epoch, at = this.now();
        this.reading = true;
        let timer;
        const reads = Promise.all(this.sources.map(s => {
            try { return Promise.resolve(s.p.getValue(s.field, READ_MS)).catch(() => null); }
            catch (e) { return null; }
        }));
        // Even if a proxy ignores its native timeout, never stack more reads
        // behind it. The race only bounds our use of the evidence.
        reads.then(() => { this.reading = false; });
        try {
            const values = await Promise.race([
                reads,
                new Promise(resolve => { timer = setTimeout(() => resolve(null), READ_MS); }),
            ]);
            if (epoch !== this.epoch || !this.foreground() || this.paused) return;
            this.fresh(this.now()); // An expired proof cannot carry intent into a successful refresh.
            if (values && this.now() - at < READ_MS
                && this.sources.every((s, i) => this.up(s) && !s.veto && s.valid(values[i]))) {
                this.evidence = { at, current: slotOf(values[2]) };
            } else this.revoke();
        } catch (e) {
            if (epoch === this.epoch) this.revoke();
        } finally {
            clearTimeout(timer);
        }
    }

    canChoose() {
        return this.hasProof() && !this.reading && !this.writing;
    }

    choose(n) {
        if (!Number.isInteger(n) || n < 1 || n > SLOTS) return;
        if (!this.canChoose()) { this.result = null; return; }
        if (this.evidence.current === n) { this.result = 'Colour is already selected'; return; }
        const at = this.now();
        if (at - this.last < GAP_MS) { this.result = 'Wait, then select again'; return; }
        const p = this.sources[2].p, epoch = this.epoch;
        if (typeof p.setValue !== 'function') return;
        this.evidence = null;
        this.writing = true;
        this.last = at;
        this.result = null;
        const done = result => {
            this.writing = false;
            if (epoch === this.epoch && this.foreground() && !this.paused) this.result = result;
        };
        try {
            // The toolkit's signals.set() intentionally queues this API. Invoke
            // the existing, already-initialized native proxy here instead. The
            // promise below only reports completion; it never sends anything.
            const response = p.setValue(SETTER, request(n), WRITE_MS);
            if (!response || typeof response.then !== 'function') {
                done('Colour could not be sent');
                return;
            }
            Promise.resolve(response).then(() => done('Colour sent'),
                () => done('Colour could not be sent'));
        } catch (e) { done('Colour could not be sent'); }
    }

    status() {
        if (this.paused) return 'Colour changes are paused';
        if (!this.foreground()) return 'Open this page to select a colour';
        if (!this.started || this.settingUp) return 'Checking stock colours';
        if (this.result) return this.result;
        if (this.writing) return 'Applying colour...';
        if (!this.up(this.sources[2])) return 'Stock colours are unavailable';
        if (!this.hasProof()) return 'Select P and stop the car';
        return 'Select a stock colour';
    }
}

module.exports = { Ambient, FRESH_MS, SLOTS };
