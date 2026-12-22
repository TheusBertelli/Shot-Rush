"""Fixed respawn policy, round transitions, seats, authority and pairing."""
import math
import unittest
from server.rooms import settings, Hub
from server.match import Match, W, visible, eye
from server.gameplay.config import MAPS


def arena(size=1, name='relay', mode='tdm'):
    roster = [dict(id=str(i), nick=str(i), team=('red' if i % 2 else 'blue'))
              for i in range(2 * (size or 1))]
    return Match(settings(dict(mode=mode, duelSize=size, map=name, bots=0,
                               respawnSeconds=5, spawnProtection=False)), roster)


class Rounds(unittest.TestCase):
    def test_seats_barrier_shop_and_team_wipe(self):
        for court in ['relay', 'kiln']:
            m = arena(2, court)
            a, b, c, d = m.actors.values()
            self.assertEqual((a['x'], a['z']), (-b['x'], -b['z']))
            self.assertEqual((a['z'], a['x']), (c['z'], -c['x']))
            self.assertTrue(m.change_loadout(a, [2, 4], 2))
            self.assertFalse(m.change_loadout(a, [2, 2], 0))
            self.assertFalse(m.change_loadout(a, [99], 0))
            self.assertEqual(m.hurt(a, b, 999, W[2]), 0)
            a["x"] = 6  # open exit, independent of the physical cover
            for n in range(240):
                a['queue'].append(dict(seq=n, forward=True, yaw=math.pi, pitch=0, press=True, fire=True))
                m.step()
                self.assertLessEqual(a['z'], -m.map['barrier'])
            self.assertAlmostEqual(a['z'], -m.map['barrier'])
            self.assertEqual(a['shots'], 0)
            self.assertEqual(m.duel.phase, 'fight')
            self.assertFalse(m.change_loadout(a, [2], 0))
            m.hurt(a, b, 999, W[2])
            for _ in range(60):
                m.step()
            self.assertEqual((b['hp'], m.scores['blue']), (0, 0))
            m.hurt(c, d, 999, W[2])
            m.step()
            self.assertEqual((m.duel.phase, m.scores['blue']), ('result', 1))
            for _ in range(75):
                m.step()
            self.assertEqual((b['hp'], b['gen'], m.duel.number), (100, 2, 2))
            self.assertGreater(a['z'], 0)
            self.assertEqual(a['kit'], [2, 4])
            self.assertEqual(m.snapshot('0')['duel']['phase'], 'equip')

    def test_disconnect_is_not_a_kill(self):
        m = arena()
        m.duel.timer = .001
        m.step()
        a, b = m.actors.values()
        b.update(connected=False, hp=0)
        for n in range(120):
            a['queue'].append(dict(seq=n, forward=True, yaw=0, pitch=0))
            m.step()
        self.assertTrue(m.snapshot('0')['duel']['waiting'])
        self.assertFalse(a['queue'])
        self.assertEqual(sum(m.scores.values()), 0)
        b.update(connected=True, hp=42)
        m.step()
        self.assertFalse(m.snapshot('0')['duel']['waiting'])
        self.assertEqual(m.duel.phase, 'fight')
        self.assertEqual(b['hp'], 42)

    def test_nineteen_rounds(self):
        m = arena()
        for n in range(19):
            m.duel.timer = .001
            m.step()
            a, b = list(m.actors.values())[::1 if n%2 == 0 else -1]
            m.hurt(a, b, 999, W[2])
            m.step()
            self.assertEqual(m.ended, n == 18)
            m.duel.timer = .001
            m.step()
        self.assertEqual(m.winner, ['blue'])
        self.assertEqual(m.scores, dict(blue=10, red=9))

    def test_team_spawn_limit_and_exit_all_maps(self):
        for name in MAPS:
            m = arena(0, name)
            a, b = m.actors.values()
            self.assertEqual(m.map['baseDepth'], 8)
            self.assertEqual(m.hurt(b, a, 500, W[2]), 0)
            self.assertEqual(a['protect'], 15)
            for _ in range(465):
                m.step()
            self.assertEqual(a['hp'], 90)
            a.update(x=0, z=0)
            for _ in range(30):
                m.step()
            self.assertEqual(a['hp'], 90)
            m.spawn(a)
            a.update(x=0, z=0)
            m.step()
            self.assertEqual(a['protect'], 0)
            self.assertFalse(a['inSpawn'])

    def test_ffa_sight_and_cancel_all_maps(self):
        for name in MAPS:
            m = arena(0, name, 'ffa')
            a, b = m.actors.values()
            a.update(protect=0)
            death = a.copy()
            m.hurt(b, a, 999, W[2])
            for _ in range(45):
                m.step()
            self.assertEqual(a['protect'], 8)
            self.assertGreaterEqual(math.hypot(a['x']-death['x'], a['z']-death['z']), 12)
            self.assertFalse(visible(m.map, eye(a), eye(b)))
            a['queue'].append(dict(seq=1, forward=True, yaw=0, pitch=0))
            m.step()
            self.assertEqual(a['protect'], 0)
            m.spawn(a)
            a.update(drawLeft=0)
            m.combat(a, dict(fire=True, press=True))
            self.assertEqual(a['protect'], 0)


class Pairing(unittest.IsolatedAsyncioTestCase):
    async def test_private_pair_two_solos_and_bot_replacement(self):
        hub = Hub()
        async def send(ws, msg):
            pass
        hub.send = send
        for key, code in [('a', 'rio'), ('b', ''), ('c', ''), ('d', 'RIO')]:
            ws = hub.sockets[key] = object()
            await hub.handle(key, ws, dict(t='room.pair', pair=code))
            room = hub.locate(key)
            room.settings['bots'] = 3
            self.assertEqual(room.bot_count(), 4-len(room.members))
            self.assertEqual(room.can_start(), key == 'd')
            self.assertNotIn('rio', str(room.state()))
        self.assertEqual(len(hub.rooms), 1)
        self.assertEqual(room.members['a']['team'], room.members['d']['team'])
        self.assertEqual(room.members['b']['team'], room.members['c']['team'])
        self.assertNotEqual(room.members['a']['team'], room.members['b']['team'])
