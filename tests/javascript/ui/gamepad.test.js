import test from 'node:test';
import assert from 'node:assert/strict';
import { buttonMask, Controller, labelSet, order, padSettings, swapButton } from '../../../public/js/entities/gamepad.js';
import { Input } from '../../../public/js/entities/input.js';

const device = (...axes) => ({ axes, buttons: Array.from({ length: 16 }, () => ({ value: 0, pressed: false })) });

test('Xbox, DualShock 4 and DualSense show the physical labels for a single mapping', () => {
    for (const id of ['054c:09cc Wireless Controller', 'Sony DualShock 4', 'DualSense']) {
        assert.equal(labelSet('auto', id)[7], 'R2');
    }
    assert.equal(labelSet('auto', 'Xbox Wireless Controller')[7], 'RT');
    assert.equal(labelSet('sony', 'XInput')[0], '×');
    const saved = padSettings({ zone: 2, vertical: 400 });
    swapButton(saved, 'reload', 0);
    const cfg = padSettings(JSON.parse(JSON.stringify(saved)));
    assert.equal(cfg.buttons.jump, 2);
    assert.equal(cfg.buttons.reload, 0);
    assert.equal(cfg.zone, 5);
    assert.equal(cfg.vertical, 120);
    assert.equal(new Set(Object.values(cfg.buttons)).size, order.length);
    cfg.buttons.jump = 0;
    assert.equal(padSettings(cfg).buttons.reload, 2);
});

test('no shots on activation, focus recovery, disconnect or a held trigger after reconnect', () => {
    const gamepad = device(0, 0, 0, 0);
    gamepad.buttons[7].value = .5;
    const pad = new Controller();
    pad.update(gamepad, buttonMask(gamepad));
    assert.equal(pad.held('fire'), false);
    pad.update(gamepad, 0);
    pad.update(gamepad, buttonMask(gamepad));
    assert.ok(pad.held('fire') && pad.edge('fire'));
    pad.update(gamepad, buttonMask(gamepad));
    assert.ok(pad.held('fire') && !pad.edge('fire'));
    pad.update(null, 0);
    pad.update(gamepad, buttonMask(gamepad));
    assert.ok(!pad.held('fire') && !pad.edge('fire'));
    gamepad.buttons[7].value = .1;
    assert.equal(buttonMask(gamepad), 0);
});

test('deadzone, menu jump and mixed keyboard do not produce phantom movement', () => {
    const pad = new Controller();
    const input = Object.assign(Object.create(Input.prototype), { pad, keys: new Set(['KeyW']) });
    const gamepad = device(.08, .05, -.11, -.04);
    pad.update(gamepad, 0);
    pad.update(gamepad, 1);
    assert.equal(pad.edge('jump'), true);
    assert.equal(pad.held('forward'), false);
    assert.equal(Math.abs(pad.yaw) + Math.abs(pad.pitch), 0);
    const move = input.movement(false);
    assert.ok(move.forward && !move.back && !move.left && !move.right);
    input.keys.clear();
    pad.update(device(.3, -.3, 0, 0), 0);
    assert.ok(input.movement(false).shift && pad.rightward && pad.forward);
    pad.update(device(-1, .06, 0, 0), 0);
    assert.ok(pad.leftward && !pad.slow && !pad.back && !pad.rightward);
});

test('controller look has the same rate at 30, 60, 120 and 240 Hz with ADS and optional Y inversion', () => {
    const pad = new Controller({ invert: true });
    pad.update(device(0, 0, .65, .55), 0);
    assert.ok(pad.pitch < 0);
    for (const hz of [30, 60, 120, 240]) {
        const yaw = pad.yaw * pad.aim(1 / hz, true, true) * hz;
        assert.ok(Math.abs(yaw - pad.yaw * .55 * .52) < 1e-9);
    }
});
