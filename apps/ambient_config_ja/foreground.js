'use strict';

// Subscribe to native RHMI components, not the kit's inferred visibility/focus
// or its deferred onClick handler. This screen has no local overlays or widget.
function bindForeground(app, ui, rows, changed, canArm, choose) {
    const rhmi = ui.rhmi;
    const inactive = { active: () => false, revokeIntent() {} };
    if (!rhmi || !rhmi.on || !rhmi.getByName || !app || !app.on) return inactive;
    const page = rhmi.getByName('MAIN');
    if (!page || !page.on || !page.getId) return inactive;
    const id = page.getId();
    if (!Number.isInteger(id) || id <= 0) return inactive;
    let stack = false, visible = false, focused = false, armed = null, held = null, stopped = false;
    const revokeIntent = () => { armed = held = null; };
    const revoke = () => { revokeIntent(); changed(); };
    const reset = () => { stack = visible = focused = false; revoke(); };
    const active = () => {
        if (stopped) return false;
        if (app.rhmiApplication !== rhmi || rhmi.getByName('MAIN') !== page) {
            stopped = true;
            reset();
            return false;
        }
        return stack && visible && focused;
    };

    rhmi.on('applicationStackChanged', value => {
        const root = value && value.ROOT_APP;
        // No other state on top or alongside this dedicated list page.
        const main = Array.isArray(root) && root.length === 1 && root[0] === id
            && Object.keys(value).every(key => key === 'ROOT_APP'
                || (Array.isArray(value[key]) && value[key].length === 0));
        if (!main) reset();
        else {
            if (stack) focused = false;
            stack = true;
            revoke();
        }
    });
    page.on('visible', ev => {
        const positive = !!ev && ev.visible === true;
        if (!positive) { reset(); return; }
        visible = true;
        focused = false;
        revoke();
    });
    page.on('focus', ev => {
        const positive = visible && !!ev && ev.focus === true;
        if (!positive || !focused) { focused = positive; revoke(); }
    });
    app.on('entryPointExecute', reset);
    app.on('shutdown', () => { stopped = true; reset(); });
    rows.forEach(([name, slot]) => {
        const button = rhmi.getByName(name);
        if (!button || !button.on) return;
        const onCurrentButton = () => active() && rhmi.getByName(name) === button;
        button.on('focus', ev => {
            // The HMI can report the selected row separately from focus.
            const row = ownValue(ev, 'row'), value = ownValue(ev, 'value');
            if (row === 0 && !hasOwn(ev, 'value')) return;
            if (value === true && (!hasOwn(ev, 'row') || row === 0) && onCurrentButton()) {
                if (held !== name) {
                    const ready = canArm();
                    held = name;
                    armed = ready ? name : null;
                }
            } else if (held === name) {
                revokeIntent();
            }
        });
        button.on('action', ev => {
            if (armed !== name) return;
            // Consume even rejected inputs. A duplicate or a second press
            // without a new native focus acquisition must not become a send.
            armed = null;
            // Row 0 on the bound, single-row native component is the only
            // supported shape here. The kit's synthesized {} isn't evidence.
            if (ownValue(ev, 'row') === 0 && Reflect.ownKeys(ev).length === 1 && onCurrentButton()) choose(slot);
        });
    });
    return { active, revokeIntent };
}

function hasOwn(ev, key) {
    return Object.prototype.hasOwnProperty.call(ev, key);
}

function ownValue(ev, key) {
    if (!ev || typeof ev !== 'object' || Object.getPrototypeOf(ev) !== Object.prototype) return undefined;
    const prop = Object.getOwnPropertyDescriptor(ev, key);
    return prop && hasOwn(prop, 'value') ? prop.value : undefined;
}

module.exports = { bindForeground };
