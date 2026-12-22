import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { AudioManager } from '../../../public/js/audio/audio.js';
import { consumeSnapshotEvents, currentActorEvent } from '../../../public/js/network/combat-feedback.js';
import { presentActorConfirmation, presentAwards, clearHitFeedback } from '../../../public/js/ui/hit-feedback.js';

// Fix only the hit result. Python supplies the actual score, medals, generations,
// two counters and the order of the events on the wire.
const fixture = String.raw`
import json
from unittest.mock import patch
from server.match import Match
from server.rooms import settings

m = Match(settings(dict(mode='ffa', bots=0, spawnProtection=False)),
          [dict(id=i, nick=i) for i in 'ab'])
actor, target = m.actors.values()
for delta in (0, 45, 120, 45, 120):
    m.tick += delta
    actor.update(drawLeft=0, reloadLeft=0)
    actor['slots'][actor['weapon']].update(cooldown=0, ammo=10)
    target.update(hp=1, armor=0, protect=0)
    hit = dict(target=target, part=dict(zone='torso', mult=1), point=[0, 1, 2], distance=2, world=False)
    with patch('server.match.cast_shot', return_value=hit):
        m.combat(actor, dict(fire=True, press=True))
    m.spawn(target)
print(json.dumps(dict(gen=actor['gen'], events=m.snapshot_shared()['events'])))
`;

test('LAN snapshot to HUD and sound: spaced kills, milestones and replayed packet', t => {
    const data = JSON.parse(execFileSync('python', ['-B', '-c', fixture], { encoding: 'utf8' }));
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const previous = globalThis.document;
    const children = { '.kc-label': {}, strong: {}, '.kc-award-label': {}, '.kc-award-glyph': { setAttribute() {} } };
    const make = () => ({ hidden: true, dataset: {}, style: { setProperty() {} }, querySelector: k => children[k] });
    const banner = make(), award = make(), marker = make();
    const hud = { 'kill-confirm': banner, 'award-confirm': award, hitmarker: marker };
    globalThis.document = { getElementById: id => hud[id], documentElement: { classList: { contains: () => true } } };
    const audio = new AudioManager(), samples = [], stages = [], medals = [], rapid = [];
    audio.sample = key => { samples.push(key); return true; };
    const visit = event => {
        if (event.actor !== 'a' || !currentActorEvent(event, data)) return;
        if (event.type === 'kill') presentAwards(event.ffaEvents, audio, 'b');
        if (event.type !== 'shot') return;
        presentActorConfirmation(event, audio, true);
        assert.equal(banner.hidden, false);
        stages.push(Number(banner.dataset.stage));
        rapid.push(event.multi);
        medals.push(award.hidden ? null : award.dataset.award);
    };
    try {
        const cursor = consumeSnapshotEvents(data.events, 0, false, visit);
        consumeSnapshotEvents(data.events, cursor, false, visit);
        assert.deepEqual(rapid, [1, 2, 1, 2, 1]);
        assert.deepEqual(stages, [1, 2, 3, 4, 5]);
        assert.deepEqual(medals, ['leader', null, 'streak-3', null, 'streak-5']);
        t.mock.timers.tick(6000);
        assert.equal(banner.hidden, true);
        assert.equal(award.hidden, true);
        assert.deepEqual(samples, stages.map(n => 'confirm-kill-' + n));
    }
    finally {
        clearHitFeedback();
        globalThis.document = previous;
    }
});
