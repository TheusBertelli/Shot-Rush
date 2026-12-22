"""Check the two counters sent to the HUD, including a posthumous elimination."""
import unittest

from server.match import Match, W
from server.rooms import settings


class KillProgression(unittest.TestCase):
    def make_match(self, mode):
        players = [dict(id=i, nick=i, team='blue' if i == 'a' else 'red') for i in 'abc']
        match = Match(settings(dict(mode=mode, bots=0, spawnProtection=False)), players)

        for actor in match.actors.values(): actor["protect"] = 0
        return match

    def test_timed_and_life_counts_are_independent(self):
        for mode in ('ffa', 'tdm'):
            with self.subTest(mode=mode):
                match = self.make_match(mode)
                actor, target, _ = match.actors.values()
                for n in range(1, 8):
                    match.tick += 120 if n % 2 else 60
                    match.hurt(actor, target, 500, W[2])
                    event = match.events[-1]
                    self.assertEqual((event['type'], event['streak'], event['multi']), ('kill', n, 1 if n % 2 else 2))
                    if mode == 'ffa':
                        self.assertEqual(f'streak-{n}' in event['ffaEvents'], n in (3, 5, 7))
                    match.spawn(target)
                    target['protect'] = 0  # this fixture skips the TDM safe period
                self.assertEqual(actor['bestStreak'], 7)

    def test_posthumous_credit_does_not_seed_the_next_life(self):
        for mode in ('ffa', 'tdm'):
            with self.subTest(mode=mode):
                match = self.make_match(mode)
                actor, rival, other = match.actors.values()
                match.hurt(rival, actor, 500, W[2])
                match.hurt(actor, other, 500, W[2])
                self.assertEqual(actor['kills'], 1)
                match.spawn(actor)
                self.assertEqual((actor['streak'], actor['multi'], actor['kills']), (0, 0, 1))
                match.hurt(actor, rival, 500, W[2])
                self.assertEqual((actor['streak'], actor['multi'], actor['kills']), (1, 1, 2))
                if mode == 'ffa':
                    self.assertEqual((actor['ffa']['streak'], actor['ffa']['points']), (1, 200))
