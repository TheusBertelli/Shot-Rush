"""Deterministic snapshot and event digest for comparing two project checkouts.

Run each checkout in a fresh process with PYTHONHASHSEED=0. The script does not
modify the checkout, start sockets, or measure performance.
"""
import argparse
import hashlib
import json
from pathlib import Path
import random
import sys


def trace(arena, mode, seed, match_type, settings, weapons):
    random.seed(seed)
    cfg = settings(dict(map=arena, mode=mode, bots=2, maxPlayers=6,
                        seconds=60, limit=50, spawnProtection=False,
                        respawnSeconds=1, overtime=True))
    m = match_type(cfg, [dict(id='a', nick='A', team='blue', kit=[0, 1]),
                         dict(id='b', nick='B', team='red', kit=[0, 1])], prepare=0.1)
    assert len(m.actors) == 4
    a, b = m.actors['a'], m.actors['b']
    digest = hashlib.sha256()
    for i in range(64):
        if i == 5:
            m.hurt(m.actors['bot-0'], b, 25, weapons[2])
            m.hurt(a, b, 200, weapons[2])
        if i == 42:
            m.hurt(b, a, 200, weapons[2])
        for j, p in enumerate((a, b)):
            p['queue'].append(dict(seq=i+1, yaw=(i % 9)*.12+j*1.5, pitch=0.,
                                   forward=i % 6 < 4, right=i % 7 == 0,
                                   jump=i % 13 == 0, crouch=i % 5 == 0,
                                   fire=i % 3 == 0, press=i % 3 == 0, reload=i % 19 == 0))
        m.step()
        if i == 60:
            m.left = 0
        payload = dict(shared=m.snapshot_shared(),
                       private=[m.snapshot(p['id'])['slots'] for p in (a, b)],
                       rng=random.getstate())
        digest.update(json.dumps(payload, sort_keys=True, ensure_ascii=False,
                                 separators=(',', ':')).encode('utf-8'))
        m.events = []
    return digest.hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--project-root', type=Path, default=Path(__file__).resolve().parents[2])
    args = parser.parse_args()
    project = args.project_root.resolve()
    if not (project / 'server' / 'match.py').is_file():
        parser.error('project-root must contain server/match.py')
    sys.path.insert(0, str(project))
    from server.match import Match, MAPS, W
    from server.rooms import settings
    print(json.dumps({f'{arena}/{mode}/{seed}': trace(arena, mode, seed, Match, settings, W)
                      for arena in MAPS for mode in ('ffa', 'tdm') for seed in (19, 72)},
                     sort_keys=True))


if __name__ == '__main__':
    main()
