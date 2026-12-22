"""Contracts for extracted authoritative simulation components."""
import random
import unittest
from unittest.mock import patch
from server import match
from server.gameplay import arena, config, damage, inventory, movement, survival, weapon_handling
from server.rooms import settings


class ServerComponents(unittest.TestCase):
    def setUp(self):
        self.addCleanup(random.setstate, random.getstate())
        random.seed(16254)

    def make_match(self, mode='ffa'):
        return match.Match(settings(dict(mode=mode, bots=0, spawnProtection=False)), [
            dict(id='a', nick='A', team='blue'), dict(id='b', nick='B', team='red'),
            dict(id='c', nick='C', team='blue'),
        ])

    def test_legacy_exports_and_shared_rules(self):
        for module, names in [(config, ('CONFIG', 'W', 'R', 'DT', 'TICK', 'MAPS')),
                              (movement, ('move', 'blocked', 'movement_state')),
                              (arena, ('world', 'navigation', 'tactical_navigation')),
                              (inventory, ('valid_kit', 'draw')),
                              (survival, ('regenerate', 'elimination_ammo')),
                              (weapon_handling, ('dispersion',)), (damage, ('shot_damage',))]:
            for name in names:
                self.assertIs(getattr(match, name), getattr(module, name), name)
        self.assertEqual((match.DT, match.TICK), (1/120, 1/30))
        self.assertIs(match.world('foundry'), arena.world('foundry'))
        self.assertIs(match.navigation('foundry'), arena.navigation('foundry'))

    def test_damage_preserves_ffa_assists_event_generation_and_respawn(self):
        m = self.make_match()
        a, b, c = m.actors.values()
        b['protect'] = 0
        gen = b['gen']
        m.hurt(c, b, 25, match.W[2])
        m.hurt(a, b, 200, match.W[2])
        self.assertEqual((a['kills'], c['assists'], b['deaths']), (1, 1, 1))
        self.assertEqual((a['ffa']['points'], c['ffa']['points']), (100, 50))
        self.assertEqual(m.events[-1]['targetGen'], gen)
        self.assertEqual(m.events[-1]['type'], 'kill')
        m.spawn(b)
        self.assertEqual((b['gen'], b['hp'], b['deaths']), (gen+1, 100, 1))
        self.assertEqual(b['ffa']['lastKiller'], a['id'])

    def test_snapshot_preserves_shared_and_private_fields(self):
        m = self.make_match('tdm')
        a = m.actors['a']
        a['ack'] = 42
        shared = m.snapshot_shared()
        self.assertNotIn('slots', shared)
        self.assertNotIn('ack', shared)
        self.assertTrue(all('ffa' not in p for p in shared['players']))
        snap = m.snapshot('a', shared)
        self.assertIs(snap['players'], shared['players'])
        self.assertIs(snap['slots'], a['slots'])
        self.assertEqual(snap['ack'], 42)
        self.assertEqual(m.snapshot('absent', shared)['slots'], [])

    def test_legacy_visibility_hook_used_in_spawn(self):
        m = self.make_match()
        with patch('server.match.visible', return_value=True) as visible:
            m.spawn(m.actors['a'])
        self.assertTrue(visible.called)

    def test_existing_cast_hook_applies_to_shot_queries(self):
        w = match.W[0]
        hit = dict(world=False, target=None, distance=w['range'])
        with patch('server.match.cast', return_value=hit) as cast:
            self.assertIs(match.cast_shot({}, [], [0, 1, 0], [1, 0, 0], w), hit)
        self.assertEqual(cast.call_count, 1)
