"""Elimination rounds. The match owns the clock, inventory and authoritative teams."""
from .config import TICK, DT, R, W
from .movement import move
from .weapon_handling import mobility

ARENAS = ('relay', 'kiln')
TARGET = 10
DEFAULT_ROUND_SECONDS = 120

class Duel:
    def __init__(self, target=TARGET, round_seconds=DEFAULT_ROUND_SECONDS):
        self.target = max(1, min(30, int(target or TARGET)))
        self.round_seconds = max(60, min(600, int(round_seconds or DEFAULT_ROUND_SECONDS)))
        self.number = 1
        self.phase = 'equip'
        self.timer = 8
        self.fight_timer = self.round_seconds
        self.last = None
        self.waiting = False

    def spawn(self, match, actor):
        # Seat order is stable across rounds and reconnects.
        side = actor['team']
        if self.number % 2 == 0:
            side = 'red' if side == 'blue' else 'blue'
        spots = [s for s in match.map['tdmSpawns'] if s['team'] == side]
        slot = actor['duelSeat'] % len(spots)
        return spots[slot if side == 'blue' else (len(spots) - 1 - slot)]

    def stage(self, match, actor):
        if not actor['connected'] or actor['hp'] <= 0:
            return
        cmd = actor['queue'].popleft() if actor['queue'] else {}
        if cmd:
            actor.update(ack=cmd['seq'], yaw=cmd['yaw'], pitch=cmd['pitch'])
        sign = 1 if actor['spawnHistory'][0]['z'] > 0 else -1
        for _ in range(R['fixedHz']//R['netHz']):
            move(actor, cmd, match.map, mobility(W[actor['weapon']], False, actor['vest']))
            cmd['jump'] = False
            if sign * actor['z'] < match.map['barrier']:
                actor.update(z=sign * match.map['barrier'], vz=0)

    def state(self):
        active_timer = self.fight_timer if self.phase == 'fight' else self.timer
        return dict(number=self.number, phase=self.phase, timer=active_timer,
                    last=self.last, waiting=self.waiting, target=self.target,
                    roundSeconds=self.round_seconds)

    def advance(self, match):
        if self.phase == 'fight':
            return False
        for a in match.actors.values():
            if self.phase == 'equip':
                self.stage(match, a)
                continue
            if a['hp'] <= 0 and a['respawn'] > 0:
                a['respawn'] = max(1e-4, a['respawn'] - TICK)
            while a['queue']:
                a['ack'] = a['queue'].popleft()['seq']
        self.timer = max(0, self.timer - TICK)
        if self.timer <= 1e-8:
            if self.phase == 'equip':
                self.phase = 'fight'
                self.fight_timer = self.round_seconds
                match.left = self.round_seconds
                for actor in match.actors.values():
                    actor['queue'].clear()
            else:
                match.rockets.clear()
                self.number = 1 + sum(match.scores.values())
                self.phase, self.timer = 'equip', 8
                self.fight_timer = self.round_seconds
                for a in match.actors.values():
                    match.spawn(a)
        return True

    def finish_round(self, match, winner):
        self.last = winner
        self.phase, self.timer = 'result', 2.5
        match.rockets.clear()
        if self.last is None:
            return  # simultaneous wipe or tied timeout replays the same round
        match.scores[self.last] += 1
        if match.scores[self.last] >= self.target:
            match.ended = True
            suffix = 'RODADA' if self.target == 1 else 'RODADAS'
            match.reason = f'{self.target} {suffix}'
            match.winner = [self.last]
            match.emit('match.end', winner=match.winner)

    def resolve(self, match):
        self.fight_timer = max(0, self.fight_timer - TICK)
        match.left = self.fight_timer
        living = [a for a in match.actors.values() if a['connected'] and a['hp'] > 0]
        alive = {a['team'] for a in living}
        if len(alive) < 2:
            self.finish_round(match, next(iter(alive), None))
            return
        if self.fight_timer <= 1e-8:
            standing = {
                side: (
                    sum(1 for a in living if a['team'] == side),
                    round(sum(a['hp'] + a.get('armor', 0) for a in living if a['team'] == side), 2)
                )
                for side in ('blue', 'red')
            }
            winner = None if standing['blue'] == standing['red'] else max(standing, key=standing.get)
            self.finish_round(match, winner)
