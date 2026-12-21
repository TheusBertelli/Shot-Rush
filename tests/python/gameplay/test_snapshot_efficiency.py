"""Verify exact serialized protocol v1 output against the pre-optimization algorithm."""
import json
import math
import random
import unittest
from server.ffa_performance import ffa_stats
from server.match import Match, W
from server.rooms import settings

# Independent frozen field contract from stage 5.4.
FIELDS = 'id nick team color bot x y z vx vy vz yaw pitch height grounded coyote crouchFatigue crouchHeld airTuck jumpStamina landLeft landStrength tagLeft tagStrength moveMode moveMax hp armor armorMax vest quiet protect respawn kills deaths assists damageDone streak bestStreak shots hits weapon kit drawLeft reloadLeft reloadTotal recoil attackAge attackVariant bloom buffer held chain gen connected ping'


def previous_snapshot(m):
    fields = FIELDS.split()
    players = [{**{k: a[k] for k in fields},
                **({k: a[k] for k in ('fallX', 'fallZ')} if a['hp'] <= 0 else {}),
                **({'ffa': ffa_stats(a)} if a.get('ffa') is not None else {})} for a in m.actors.values()]
    return dict(t='snapshot', tick=m.tick, left=m.left, overtime=m.extra, prepare=m.prepare,
                prepareSecond=max(0, math.ceil(m.prepare-1e-8)), players=players, scores=m.scores,
                ended=m.ended, winner=m.winner, reason=getattr(m, 'reason', ''), restart=m.restart,
                events=m.events, rockets=[dict(id=q['id'], pos=q['pos'], direction=q['d']) for q in m.rockets])


class SnapshotEfficiency(unittest.TestCase):
    def test_exact_json_contract(self):
        self.addCleanup(random.setstate, random.getstate())
        for mode in ('ffa', 'tdm'):
            random.seed(55)
            m = Match(settings(dict(mode=mode, bots=2, spawnProtection=False)), [
                dict(id='a', nick='Á', team='blue'), dict(id='b', nick='B', team='red')])
            for i in range(8):
                if i == 2:
                    m.hurt(m.actors['a'], m.actors['b'], 1000, W[2])
                if i == 4:
                    m.spawn(m.actors['b'])
                m.step()
                expected = json.dumps(previous_snapshot(m), separators=(',', ':'))
                actual = json.dumps(m.snapshot_shared(), separators=(',', ':'))
                self.assertEqual(expected, actual, (mode, i))
                m.events = []
