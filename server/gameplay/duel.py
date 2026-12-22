"""Elimination rounds. The match owns the clock, inventory and authoritative teams."""
from .config import TICK, DT, R, W
from .movement import move
from .weapon_handling import mobility

ARENAS = ('relay', 'kiln')
TARGET = 10

class Duel:
    def __init__(self):
        self.number = 1
        self.phase = 'equip'
        self.timer = 8
        self.last = None
        self.waiting = False

    def spawn(self, match, actor):
        # Seat order is stable across rounds and reconnects.
        slot = actor['duelSeat']
        side = actor['team']
        if self.number % 2 == 0:
            side = 'red' if side == 'blue' else 'blue'
        spots = [s for s in match.map['tdmSpawns'] if s['team'] == side]
        return spots[slot if side == 'blue' else 1-slot]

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
        return dict(number=self.number, phase=self.phase, timer=self.timer, last=self.last, waiting=self.waiting)

    def advance(self, match):
        if self.phase == 'fight':
            return False
        for a in match.actors.values():
            if self.phase == 'equip':
                self.stage(match, a)
                continue
            while a['queue']:
                a['ack'] = a['queue'].popleft()['seq']
        self.timer = max(0, self.timer - TICK)
        if self.timer <= 1e-8:
            if self.phase == 'equip':
                self.phase = 'fight'
                match.left = 0
                for actor in match.actors.values():
                    actor['queue'].clear()
            else:
                match.rockets.clear()
                self.number = 1 + sum(match.scores.values())
                self.phase, self.timer = 'equip', 8
                for a in match.actors.values():
                    match.spawn(a)
        return True

    def resolve(self, match):
        alive = {a['team'] for a in match.actors.values() if a['connected'] and a['hp'] > 0}
        if len(alive) == 2:
            return
        self.last = next(iter(alive), None)
        self.phase, self.timer = 'result', 2.5
        match.rockets.clear()
        if self.last is None:
            return  # simultaneous wipe replays the same round
        match.scores[self.last] += 1
        if match.scores[self.last] == TARGET:
            match.ended = True
            match.reason = '10 RODADAS'
            match.winner = [self.last]
            match.emit('match.end', winner=match.winner)
