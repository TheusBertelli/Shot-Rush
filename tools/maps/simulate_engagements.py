"""Deterministic live-server simulations. Invoke from the project root with python -m tools.maps.simulate_engagements."""
import json
import math
import random
from server.gameplay.config import MAPS
from server.gameplay.duel import ARENAS
from server.rooms import Match, settings


def play(name, mode, duel, trial, seed):
    random.seed(seed)
    count = duel * 2 or (6 if mode == 'tdm' else (5 if trial == 0 else 8))
    loadouts = [[0, 1], [5, 1]] if not trial else [[2, 1], [6, 1]]
    members = [dict(id=str(i), nick=str(i), bot=True, team='blue' if i % 2 == 0 else 'red',
                    kit=loadouts[(i + trial) % 2].copy()) for i in range(count)]
    match = Match(settings(dict(map=name, mode=mode, duelSize=duel, bots=0, limit=200,
                                maxPlayers=count, difficulty='hard' if trial else 'medium')), members)
    ranges = [0, 0, 0]
    first = None
    damage = match.hurt

    def observe(a, b, *args, **kwargs):
        nonlocal first
        health = b['hp'] + b['armor']
        value = damage(a, b, *args, **kwargs)
        if a is not b and b['hp'] + b['armor'] < health:
            if first is None:
                first = round(match.tick / 30, 2)
            d = math.hypot(a['x'] - b['x'], a['z'] - b['z'])
            ranges[0 if d < 10 else 1 if d < 22 else 2] += 1
        return value

    match.hurt = observe
    for _ in range((52 if duel else 30) * 30):
        match.step()
    return dict(map=name, mode=f'{duel}v{duel}' if duel else mode, trial=trial, seed=seed,
                firstHit=first, hits=ranges, kills=sum(p['kills'] for p in match.actors.values()),
                shots=sum(p['shots'] for p in match.actors.values()), rounds=sum(match.scores.values()) if duel else None)


if __name__ == '__main__':
    cases = [(name, mode, 0) for name in MAPS for mode in ('ffa', 'tdm')]
    cases.extend((name, 'tdm', size) for name in ARENAS for size in (1, 2))
    for i, case in enumerate(cases):
        for trial in range(2):
            print(json.dumps(play(*case, trial, 22100 + i * 2 + trial)), flush=True)
