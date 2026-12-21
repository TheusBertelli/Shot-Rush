"""Spawn selection and actor reset; visibility supplied by the match facade."""
import math, random
from .config import KITS, W, R, TICK
from .common import dist
from .inventory import draw
from .movement import eye, movement_state
from .survival import equip_armor
from ..ai_combat import role_for, new_combat
from ..ai_adaptation import new_adaptation

def spawn_actor(self, a, visible):
    if a.get('nextKit'):
        a['kit'] = a.pop('nextKit')
        a['vest'] = a.pop('nextVest', a['vest'])
    if a['bot'] and a['gen'] > 0:
        a['kit'] = list(KITS[(a['color']+a['gen']*3)%len(KITS)])
    if a['bot']:
        a['vest'] = min(2, 8-sum(W[i]['cost'] for i in a['kit']))
    equip_armor(a, a['vest'])
    used = [p for p in self.actors.values() if p is not a and p['hp'] > 0]
    enemies = [p for p in used if not a['team'] or a['team'] != p['team']]
    sp = [s for s in (self.map.get('tdmSpawns', self.map['spawns']) if a['team'] else self.map['spawns']) if not a['team'] or s['team'] == a['team']]
    history = a.get('spawnHistory', [])
    def clearance(s):
        return min((dist(s, p) for p in used), default = 100)
    def enemy_distance(s):
        return min((dist(s, p) for p in enemies), default = 100)
    safe = [s for s in sp if clearance(s) >= 8 and enemy_distance(s) >= 12]
    free = [s for s in sp if clearance(s) >= 3]
    pool = safe or free or [s for s in sp if clearance(s) >= max(map(clearance, sp))-.01]
    def score(s):
        return min(32, enemy_distance(s))+min(18, clearance(s))-sum((24 if dist(s, p) < 40 and visible(self.map, [s['x'], s['y']+1.5, s['z']], eye(p)) else 0)+(5 if dist(s, p) < 12 else 0) for p in enemies)-10*sum(dist(s, p) < 7 for p in self.deathSpots if self.tick-p['tick'] < 300)
    ranked = sorted(pool, key = score, reverse = True)
    top = score(ranked[0])
    good = [s for s in ranked if score(s) >= top-5]
    fresh = [s for s in good if not any(dist(s, p) < .1 for p in history)]
    s = random.choice((fresh or good)[: 4]);
    if not a['team'] and clearance(s) < 3:
        alternatives = [self.nav['nodes'][i] for i in self.nav['walkable'] if self.nav['nodes'][i]['y'] == 0 and (not a['team'] or (self.nav['nodes'][i]['z'] < 0 if a['team'] == 'blue' else self.nav['nodes'][i]['z'] > 0)) and clearance(self.nav['nodes'][i]) >= 3]
        if alternatives:
            n = max(alternatives, key = clearance)
            s = {**s, 'x': n['x'], 'y': n['y'], 'z': n['z']}
    a['spawnHistory'] = [s, *history][: 3]
    a.update(x = s['x'], y = s['y'], z = s['z'], yaw = s.get('yaw', 0), pitch = 0, vx = 0, vy = 0, vz = 0, height = R['height'], grounded = True, coyote = R['coyote'], hp = 100, protect = self.options['spawnProtection'], respawn = 0, weapon = a['kit'][0], slots = [dict(ammo = w['mag'], reserve = w['reserve'], cooldown = 0) for w in W], drawLeft = draw(a['kit'][0]), reloadLeft = 0, reloadTotal = 0, recoil = 0, attackAge = 10, attackVariant = 0, bloom = 0, buffer = 0, held = 0, chain = 0, contrib = {}, gen = a['gen']+1, think = 0, path = [], reaction = 0, target = None, brain = 'PATROL', lastKnown = None, memory = 0, coverLeft = 0, coverCooldown = 0, step = 0, audioFall = 0, audioLandCooldown = 0, stepCooldown = 0, stepMode = None)
    # An elimination credited after death belongs to the score, never to the next life.
    if a['team'] and a['gen'] > 1:
        a['protect'] = 5.0
    a.update(fired=False, armorSpent=0, fallX=0, fallZ=0)
    a.update(streak=0, multi=0, lastKill=-999)
    a.update(movement_state())
    a['queue'].clear()
    if a['bot']:
        a.update(role = role_for(a['color']), adaptation = new_adaptation(), adaptWait = 0, adaptDistance = 1, adaptCover = 0, combatState = new_combat(), radioWait = 0, radioGoal = None, radioReceived = 0, aimHead = False, weaponThink = 0, scan = a['color']%3*TICK, think = a['color']*.023, observed = None, observedGen = None, pendingTarget = None, pendingGen = None, memoryTotal = 0, stimulus = None, arrived = False, heldState = 0, planWait = 0, threats = 0, aiGoal = None, seen = False, navProgress = dict(id = -1, elapsed = 0, best = math.inf), navAvoid = None, navAvoidLeft = 0, navRecoveries = 0, navExpansions = 0, navCover = None, navRecent = [], navShortcut = 0, navDestination = None, navMoveWait = 0, navMoveOK = True)
