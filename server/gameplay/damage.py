"""Damage and elimination transitions for authoritative matches."""
import math
from .common import clamp
from .movement import apply_tag
from .survival import elimination_ammo
from ..ffa_performance import ffa_death, ffa_standing

def shot_damage(w, h):
    start = w.get('falloffStart', w['range']*.35)
    t = clamp((h['distance']-start)/(w['range']-start), 0, 1)
    fall = 1-(1-w['falloff'])*t
    if w['kind'] == 'knife':
        return w['damage']
    if w['kind'] == 'shotgun':
        amount = w['damage']*min(1.65, h['part']['mult'])*(w['falloff']+(1-w['falloff'])*(1-t)**2.8)
    else:
        amount = w['damage']*h['part']['mult']*fall
    return math.floor(amount*h.get('penetrationFactor', 1)+.5)

def apply_damage(self, a, b, n, w, selfhit = False, wallbang = False, impact = None):
    if self.duel and self.duel.phase != 'fight':
        return 0
    if b.get('awaitingEntry') or b['hp'] <= 0 or b['protect'] > 0 or n <= 0 or (not selfhit and a['team'] and a['team'] == b['team']):
        return 0
    old = b['hp']+b['armor']
    damage = max(1, math.floor(n+.5))
    shield = min(b['armor'], damage)
    b['armor'] -= shield
    b['armorSpent'] = b.get('armorSpent', 0) + shield
    if shield > 0 and b['armor'] == 0:
        self.emit('armor.break', actor = a['id'], target = b['id'], weapon = w['id'])
    b['hp'] = max(0, b['hp']-(damage-shield))
    b['quiet'] = 0
    a['quiet'] = 0
    if b['hp'] > 0 and a is not b:
        apply_tag(b, w)
    self.emit('hurt', actor = a['id'], target = b['id'], origin = [b['x'], b['y']+b['height']*.65, b['z']], health = max(0, old-b['hp']-b['armor']-shield), shield = shield, armorBreak = shield > 0 and b['armor'] == 0, killed = b['hp'] == 0)
    if a is not b:
        self.emit('damage.direction', actor = a['id'], target = b['id'], origin = [a['x'], a['y'], a['z']])
    if a is not b:
        dealt = old-b['hp']-b['armor']
        a['damageDone'] += dealt
        prior, at = b['contrib'].get(a['id'], (0, -1000))
        b['contrib'][a['id']] = (dealt+(prior if self.tick-at <= 240 else 0), self.tick)
    if a is not b and b['bot']:
        b['scan'] = min(b['scan'], 0) # damage triggers re-evaluation, not omniscience
    if not b['hp']:
        # Keep only the impulse, never the attacker's identity/position in the pose.
        x, z = (a['x'], a['z']) if impact is None else (impact[0], impact[2])
        dx, dz = b['x'] - x, b['z'] - z
        length = math.hypot(dx, dz)
        if length > .001:
            b.update(fallX=dx / length, fallZ=dz / length)
        else:
            b.update(fallX=math.sin(b['yaw']), fallZ=math.cos(b['yaw']))
        self.deathSpots.append(dict(x = b['x'], z = b['z'], tick = self.tick))
        self.deathSpots = self.deathSpots[-24:]
        b['deaths'] += 1
        b['streak'] = 0
        b['multi'] = 0
        b['lastKill'] = -999
        b['respawn'] = self.options['respawnSeconds']
        b['queue'].clear()
        if a is not b:
            a['kills'] += 1
            a['multi'] = a['multi']+1 if self.tick-a['lastKill'] <= 90 else 1
            a['lastKill'] = self.tick
            a['streak'] += 1
            a['bestStreak'] = max(a['bestStreak'], a['streak'])
            if a['team']:
                for id, (damage, at) in b['contrib'].items():
                    helper = self.actors.get(id)
                    if helper is not None and helper is not a and helper['team'] == a['team'] and damage >= 20 and self.tick-at <= 240:
                        helper['assists'] += 1
            if not self.duel:
                elimination_ammo(a)
            if a['team'] and not self.duel:
                self.scores[a['team']] += 1
        ffa_events = ffa_death(a, b, b['contrib'], self.actors, self.tick) if b.get('ffa') is not None else []
        if a is not b and a.get('ffa') is not None:
            ffa_events += ffa_standing(self.actors.values(), a)
        self.emit('kill', actor = a['id'], target = b['id'], weapon = w['id'], origin = [b['x'], b['y'], b['z']], selfhit = selfhit, wallbang = wallbang, multi = a['multi'], streak = a['streak'], ffaEvents = ffa_events)
    return old-b['hp']-b['armor']
