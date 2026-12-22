"""Authoritative LAN entry, attack and loadout windows."""
import unittest
from server.match import Match, W
from server.rooms import settings
from server.ai_combat import track_visible, track_time


class Entry(unittest.TestCase):
    def setup_arena(self, mode='tdm'):
        m = Match(settings(dict(mode=mode, bots=0, spawnProtection=False)),
                  [dict(id='a', nick='A', team='blue'), dict(id='b', nick='B', team='red')])
        m.stage_players()
        a, b = m.actors.values()
        m.prepare = 0
        return m, a, b

    def test_protection_is_not_a_timer(self):
        for mode in ('ffa', 'tdm'):
            m, a, b = self.setup_arena(mode)
            m.prepare = .01
            self.assertFalse(m.enter(a))
            left = m.left
            for _ in range(180):
                m.step()
            self.assertEqual(left, m.left)
            self.assertTrue(m.enter(a))
            self.assertFalse(m.enter(a))
            for _ in range(220):
                m.step()
            m.hurt(a, b, 999, W[1])
            m.combat(b, dict(press=True))
            self.assertEqual(b['hp'], 100)
            self.assertFalse(b['fired'])
            self.assertTrue(m.enter(b))
            self.assertEqual(b['protect'], 8 if mode == 'ffa' else 15)

    def test_first_real_shot_locks_until_death(self):
        for mode in ('ffa', 'tdm'):
            m, a, b = self.setup_arena(mode)
            m.enter(a)
            m.enter(b)
            self.assertTrue(m.change_loadout(a, [1], 1))
            a.update(drawLeft=0, auto=False)
            a['slots'][1]['ammo'] = 0
            m.combat(a, dict(press=True))
            self.assertEqual(m.loadout_status(a), 'open')
            a['slots'][1]['ammo'] = 3
            a['slots'][1]['cooldown'] = 0  # after the dry-fire delay
            m.combat(a, dict(press=True))
            self.assertTrue(a['fired'])
            self.assertFalse(m.change_loadout(a, [0], 0))
            a.update(protect=0, inSpawn=False)
            m.hurt(b, a, 500, W[0])
            self.assertTrue(m.change_loadout(a, [0], 0))
            m.spawn(a)
            self.assertEqual(a['kit'], [0])
            self.assertEqual(m.loadout_status(a), 'open')

    def test_changed_weapon_is_drawn_and_direct_hit_defeats_heavy_vest(self):
        for mode in ['ffa', 'tdm']:
            m, a, b = self.setup_arena(mode)
            m.enter(a)
            m.enter(b)
            self.assertTrue(m.change_loadout(a, [0, 1], 0))
            self.assertTrue(m.change_loadout(a, [0, 4], 0))
            self.assertEqual(a['weapon'], 4)
            b.update(armor=50, armorMax=50, hp=100, protect=0)
            m.rockets.append(dict(id=2, actor=a, weapon=W[4], remaining=5,
                                  pos=[b['x'], b['y'] + 1.02, b['z'] + .59], d=[0, 0, -1]))
            m.projectiles()
            self.assertEqual((b['hp'], b['armor']), (0, 0))

    def test_base_and_fifteen_seconds(self):
        m, a, b = self.setup_arena()
        m.enter(a)
        m.enter(b)
        m.spawn(a)
        self.assertEqual(a['spawnHistory'][0]['team'], a['team'])
        self.assertEqual(a['protect'], 15)
        for _ in range(449):
            m.step()
        self.assertGreater(a['protect'], 0)
        m.step()
        self.assertEqual(a['protect'], 0)
        a['z'] += 7
        self.assertEqual(m.loadout_status(a), 'base')
        self.assertFalse(m.change_loadout(a, [1], 0))
        m.spawn(a)
        a['drawLeft'] = 0
        m.combat(a, dict(press=True, fire=True))
        self.assertEqual(a['protect'], 15)
        self.assertEqual(m.loadout_status(a), 'locked')

    def test_vectors_in_snapshot_and_reset(self):
        for x, z in [(0,1),(0,-1),(-1,0),(1,0)]:
            m, a, b = self.setup_arena('ffa')
            m.enter(a)
            m.enter(b)
            b["protect"] = 0
            a.update(x=b['x']-x, z=b['z']-z)
            m.hurt(a, b, 500, W[1])
            target = m.snapshot_shared()['players'][1]
            self.assertEqual((target['fallX'], target['fallZ']), (x,z))
            m.spawn(b)
            self.assertNotIn('fallX', m.snapshot_shared()['players'][1])

    def test_no_tracking_on_new_target_or_teleport(self):
        observer = dict(observed=dict(x=0,z=0), trackAge=.1)
        track_visible(observer, dict(x=.5,z=0), True)
        self.assertEqual(observer['trackX'], 5)
        for continuous, x in [(True, 5), (False, .5)]:
            observer['trackAge'] = .1
            track_visible(observer, dict(x=x,z=0), continuous)
            self.assertEqual(observer['trackX'], 0)
        self.assertEqual(track_time(.25, .19, 'rifle'), 0)


class Reconnect(unittest.IsolatedAsyncioTestCase):
    async def test_reconnect_does_not_refresh_protection_or_clear_first_attack(self):
        from server.rooms import Hub

        class Socket:
            async def send(self, raw):
                pass

        hub = Hub()
        first, second = Socket(), Socket()
        hub.sockets['a'] = first
        await hub.handle('a', first, dict(t='room.create', settings=dict(mode='tdm', bots=1)))
        room = hub.locate('a')
        await hub.handle('a', first, dict(t='room.start'))
        actor = room.match.actors['a']
        room.match.prepare = 0
        mid, gen = room.match_id, actor['gen']
        await hub.handle('a', first, dict(t='match.enter', matchId=mid, gen=gen-1))
        self.assertTrue(actor['awaitingEntry'])
        await hub.handle('a', first, dict(t='match.enter', matchId=mid, gen=gen))
        actor.update(drawLeft=0, hp=41, protect=7)
        room.match.combat(actor, dict(fire=True, press=True))
        self.assertTrue(actor['fired'])
        await hub.disconnect('a', first)
        hub.sockets['b'] = second
        try:
            restored = await hub.handle('b', second, dict(t='resume', token=hub.sessions['a']))
            self.assertEqual(restored, 'a')
            self.assertEqual((actor['hp'], actor['gen'], actor['protect']), (41, gen, 7))
            self.assertFalse(actor['awaitingEntry'])
            self.assertEqual(room.match.loadout_status(actor), 'locked')
            original = actor['kit'].copy()
            await hub.handle('a', second, dict(t='room.loadout', matchId=mid, gen=gen, kit=[1], vest=0))
            self.assertEqual(actor['kit'], original)
        finally:
            hub.retire(second)
