"""Authoritative simulation for the fictional LAN arena. No client hit or position claims."""
import json, math, random, heapq
from pathlib import Path
from collections import deque
from functools import lru_cache
from .ffa_performance import new_ffa, ffa_stats, ffa_death, ffa_standing
from .match_rules import match_options, match_decision, OVERTIME_SECONDS
from .spatial import index_static_map, nearby
from .ai_foundation import AI, confidence, in_view, hearing_range, sound_position, choose_action
from .ai_adaptation import new_adaptation, observe_encounter, adaptation_bias
from .ai_combat import role_for, ideal_distance, profile as combat_profile, aim_step, new_combat, reset_combat, update_combat, record_shot, shot_pitch, accept_radio, track_visible, track_time
from .tactical_navigation import TacticalNavigation, reached, track_progress

# Compatibility exports: existing consumers may still import from server.match.
from .gameplay.config import DATA, CONFIG, W, R, PARTS, PEN, KNIFE, SURVIVAL, DT, TICK, EPS, MAPS, LEGACY_MAPS, KITS, DIFF
from .gameplay.common import clamp, approach, num, dist
from .gameplay.inventory import valid_kit, draw
from .gameplay.survival import equip_armor, regenerate, elimination_ammo, knock
from .gameplay.weapon_handling import spray_angles, resume_chain, mobility, interval, steady, handling, decay_bloom, add_bloom, expire_chain, movement_penalty, crouch_ratio, dispersion, direction
from .gameplay.movement import eye, ramp, overlap, ramp_support, surfaces, floor, inside_bounds, blocked, recover, movement_state, is_walking, tag_factor, apply_tag, move
from .gameplay.geometry import clip, boxplanes, part_pose, ai_visible
from .gameplay.arena import map_key, world, navigation, nav_surface, nav_traversable, physical_connector, tactical_navigation, floor_kind
from .gameplay.damage import shot_damage, apply_damage
from .gameplay.respawn import spawn_actor, update_protection, in_base
from .gameplay.duel import Duel
from .gameplay.snapshot import build_shared_snapshot


ROCKET_RADIUS = .0495

def cast(m, actors, o, d, limit, radius = 0):
    hit = {'distance': limit, 'world': False, 'target': None, 'normal': None, 'part': None}
    # Conservative ray-segment AABB rejection avoids testing roof volumes for ground combat.
    bounds = m.get('solidBounds')
    end = [o[i]+d[i]*limit for i in range(3)]
    x, X = sorted((o[0], end[0]))
    y, Y = sorted((o[1], end[1]))
    z, Z = sorted((o[2], end[2]))
    eps = 1e-7+radius
    for j, planes in enumerate(m['solids']):
        if bounds:
            l, h, b, t, f, k = bounds[j]
            if Y < b-eps or y > t+eps or X < l-eps or x > h+eps or Z < f-eps or z > k+eps:
                continue
        v = clip(o, d, planes, hit['distance'], radius)
        if v:
            hit.update(distance = v[0], normal = v[1], world = True, material = m['blocks'][j].get('material', 'concrete') if j < len(m.get('blocks', [])) else m['ramps'][j-len(m.get('blocks', []))].get('material', 'deck') if m.get('ramps') else 'concrete')
    if d[1] < -1e-10 and max(0, (radius-o[1])/d[1]) <= hit['distance']:
        hit.update(distance = max(0, (radius-o[1])/d[1]), normal = [0, 1, 0], world = True, material = floor_kind(m, o[0]+d[0]*max(0, (radius-o[1])/d[1]), o[2]+d[2]*max(0, (radius-o[1])/d[1])))
    for a in actors:
        if a['hp'] <= 0 or a.get('awaitingEntry') or not a.get('connected', True):
            continue
        c, s = math.cos(a['yaw']), math.sin(a['yaw'])
        x, z = o[0]-a['x'], o[2]-a['z']
        lo = [c*x-s*z, o[1]-a['y'], s*x+c*z]
        ld = [c*d[0]-s*d[2], d[1], s*d[0]+c*d[2]]
        scale = a['height']/R['height']
        for p in PARTS:
            py, ph = part_pose(p, a['height'])
            v = clip(lo, ld, boxplanes(p['x'], py, p['z'], p['w'], ph, p['d']), hit['distance'], radius)
            if v and (v[0] < hit['distance'] or (radius and not hit['world'] and not hit['target'] and v[0] == hit['distance'])):
                hit.update(distance = v[0], target = a, part = p, world = False, normal = None, material = None)
    hit['point'] = [o[i]+d[i]*hit['distance']-(hit['normal'][i]*radius if hit['world'] and hit['normal'] else 0) for i in range(3)]
    return hit
def cast_shot(m, actors, o, d, w):
    """Fictional gameplay penetration using the same convex intervals as the client."""
    power = PEN['classes'].get(w.get('penetration'), 0)
    first = cast(m, actors, o, d, w['range'])
    if not power or not first['world']:
        return first
    end = cast({**m, 'solids': [], 'solidBounds': []}, actors, o, d, w['range'])
    spans = []
    blocks = m.get('blocks', [])
    ramps = m.get('ramps', [])
    for j, planes in enumerate(m['solids']):
        h = clip(o, d, planes, math.inf, span = True)
        if not h or h[0] > end['distance']+1e-8:
            continue
        b = blocks[j] if j < len(blocks) else ramps[j-len(blocks)] if j-len(blocks) < len(ramps) else None
        mat = b.get('material', 'deck' if j >= len(blocks) else 'concrete') if b else 'concrete'
        hard = b is None or b.get('penetrationBlocked') is True or b.get('id') in ('north', 'south', 'west', 'east')
        if hard or h[2]-h[0] > 1e-8:
            spans.append((h, mat, hard))
    spans.sort(key = lambda s: (s[0][0], -int(s[2]), -s[0][2]))
    penetrations = []
    remaining = power
    cursor = 0
    def point(t):
        return [o[i]+d[i]*t for i in range(3)]
    for (lo, n, hi, exitn), mat, hard in spans:
        if hi <= cursor+1e-8 and not hard:
            continue
        entry = max(cursor, lo)
        cost = PEN['entry']+(hi-entry)*PEN['materials'].get(mat, PEN['defaultResistance'])
        if hard or hi >= end['distance']-1e-8 or len(penetrations) >= PEN['maxSurfaces'] or (remaining-cost)/power < PEN['minFactor']:
            return dict(distance = entry, target = None, part = None, world = True, normal = n, material = mat, point = point(entry), penetrations = penetrations, penetrationFactor = remaining/power)
        remaining -= cost
        cursor = hi
        penetrations.append(dict(entry = point(entry), exit = point(cursor), normal = n, exitNormal = exitn, material = mat))
    return {**end, 'penetrations': penetrations, 'penetrationFactor': remaining/power}
def visible(m, o, p):
    d = [p[i]-o[i] for i in range(3)]
    l = math.hypot(*d)
    return l < .001 or not cast(m, [], o, [v/l for v in d], max(0, l-.002))['world']
def splash(m, hit, a, w):
    if hit['target'] is a:
        return w['damage']
    n = hit['normal'] or [0, 0, 0]
    o = [hit['point'][i]+n[i]*.025 for i in range(3)]
    best = 0
    scale = a['height']/R['height']
    c, s = math.cos(a['yaw']), math.sin(a['yaw'])
    dx, dz = o[0]-a['x'], o[2]-a['z']
    local = [c*dx-s*dz, o[1]-a['y'], s*dx+c*dz]
    for p in PARTS:
        py, ph = part_pose(p, a['height'])
        mid = [p['x'], py, p['z']]
        half = [p['w']/2, ph/2, p['d']/2]
        closest = [clamp(local[i], mid[i]-half[i]+.015, mid[i]+half[i]-.015) for i in range(3)]
        for x, y, z in (mid, closest):
            pt = [a['x']+c*x+s*z, a['y']+y, a['z']-s*x+c*z]
            d = math.dist(pt, o)
            if d < w['blast'] and visible(m, o, pt):
                best = max(best, round(w['damage']*w.get('splashScale', .86)*(1-d/w['blast'])))
    return best
class Match:
    def __init__(self, settings, members, prepare = 0):
        self.prepare = prepare
        self.settings = settings
        self.options = match_options(settings)
        self.duel = Duel(settings.get("duelRounds", settings.get("limit", 10)), settings.get("roundSeconds", 120)) if settings.get("duelSize") else None
        self.extra = False
        layout = map_key(settings['map'], settings['mode'])
        self.map = world(layout)
        self.nav = navigation(layout)
        self.tactical = tactical_navigation(layout)
        self.actors = {}
        self.events = []
        self.rockets = []
        self.tick = 0
        self.left = settings['seconds']
        self.ended = False
        self.winner = None
        self.scores = {'blue': 0, 'red': 0}
        self.restart = 12
        self.eventid = 0
        self.deathSpots = []
        self.aiScans = AI['maxServerScans']
        self.aiPlans = 2
        for m in members:
            self.add(m)
        counts = {t: sum(a['team'] == t for a in self.actors.values()) for t in ('blue', 'red')}
        for i in range(settings['bots']):
            if len(self.actors) >= settings['maxPlayers']:
                break
            team = min(counts, key = counts.get) if settings['mode'] == 'tdm' else None
            if team:
                counts[team] += 1
            self.add({'id':f'bot-{i}', 'nick':f'BOT {i+1:02}', 'team': team, 'kit': KITS[i%len(KITS)], 'bot': True})
    def add(self, m):
        raw_kit, raw_vest = list(m.get('kit', [0, 1])), m.get('vest', 0)
        if not valid_kit(raw_kit, raw_vest):
            raw_kit, raw_vest = [0, 1], 0
        a = dict(id = m['id'], nick = m['nick'], team = m.get('team') if self.settings['mode'] == 'tdm' else None, kit = raw_kit, vest = raw_vest, bot = m.get('bot', False), ping = 0, color = next(i for i in range(9) if i not in [v['color'] for v in self.actors.values()]), kills = 0, deaths = 0, assists = 0, damageDone = 0, streak = 0, bestStreak = 0, multi = 0, lastKill = -999, shots = 0, hits = 0, ack = 0, queue = deque(maxlen = 8), connected = True, gen = 0, auto = True)
        if self.settings['mode'] == 'ffa':
            a['ffa'] = new_ffa()
        if self.duel:
            a['duelSeat'] = sum(p['team'] == a['team'] for p in self.actors.values())
        self.spawn(a)
        self.actors[a['id']] = a
    def spawn(self, a):
        return spawn_actor(self, a, visible)
    def stage_players(self):
        for actor in self.actors.values():
            if not actor['bot']:
                actor.update(awaitingEntry=True, protect=1.0)

    def enter(self, actor):
        if self.prepare > 0 or self.ended or not actor.get('awaitingEntry') or not actor['connected']:
            return False
        actor['queue'].clear()
        actor.update(awaitingEntry=False, protect=self.options["spawnProtection"])
        return True

    def loadout_status(self, actor):
        if self.ended or actor['bot'] or not actor['connected']:
            return 'locked'
        if self.duel:
            return 'open' if self.duel.phase == 'equip' else 'locked'
        if actor['hp'] <= 0:
            return 'respawn'
        if actor['fired']:
            return 'locked'
        if actor['team'] and not in_base(actor):
            return 'base'
        return 'open'

    def change_loadout(self, actor, kit, vest):
        if not valid_kit(kit, vest):
            return False
        status = self.loadout_status(actor)
        if status == 'respawn':
            actor.update(nextKit=list(kit), nextVest=vest)
            return True
        if status != 'open':
            return False
        if actor['kit'] != kit:
            selected = next((i for i in kit if i not in actor['kit']), kit[0])
            actor['kit'] = list(kit)
            self.select(actor, selected)
        # Switching gear must never heal, clear damage or refill magazines.
        if actor['vest'] != vest:
            missing = max(actor['armorSpent'], actor['armorMax'] - actor['armor'])
            actor.update(vest=vest, armorMax=25 * vest, armor=max(0, 25 * vest - missing))
        return True

    def emit(self, kind, **data):
        # Generation tags are presentation metadata; protocol and simulation are unchanged.
        source = self.actors.get(data.get('actor'))
        target = self.actors.get(data.get('target'))
        if source is not None:
            data.setdefault('actorGen', source['gen'])
        if target is not None:
            data.setdefault('targetGen', target['gen'])
        self.eventid += 1
        self.events.append(dict(type = kind, eventId = self.eventid, **data))
        if kind in ('shot', 'launch', 'step', 'land', 'reload', 'impact'):
            source = self.actors.get(data.get('actor'))
            if source is None:
                return
            if kind == 'impact':
                if not any(w['id'] == data.get('weapon') and w.get('blast') for w in W):
                    return
                kind = 'explosion'
            if kind == 'step' and data.get('mode') == 'crouch':
                kind = 'crouch'
            if kind == 'shot' and data.get('weapon') == W[KNIFE]['id']:
                kind = 'melee'
            self.hear(kind, data.get('origin', eye(source)), source, data.get('strength', 1))
    def hear(self, kind, origin, source, strength = 1):
        profile = AI['difficulty'][self.settings['difficulty']]
        reach = hearing_range(kind, profile, False, strength)
        if reach <= 0:
            return
        blocked_reach = reach*AI['occludedHearing']
        for b in self.actors.values():
            if not b['bot'] or b is source or b['team'] and b['team'] == source['team'] or b['hp'] <= 0 or b['seen']:
                continue
            d = math.dist([b['x'], b['y']+1.2, b['z']], origin)
            if d >= reach:
                continue
            if d >= blocked_reach and not ai_visible(self.map, eye(b), origin):
                continue
            duration = profile['memory']*.72
            if b['memory'] > duration and b['stimulus'] == 'vision':
                continue
            b.update(lastKnown = sound_position([origin[0], origin[1] if kind == 'explosion' else source['y'], origin[2]]), memory = duration, memoryTotal = duration, stimulus = kind, arrived = False)

    def hurt(self, a, b, n, w, selfhit = False, wallbang = False, impact = None):
        return apply_damage(self, a, b, n, w, selfhit, wallbang, impact)
    def select(self, a, i):
        if i in a['kit']+[KNIFE] and i != a['weapon']:
            a.update(weapon = i, drawLeft = draw(i), reloadLeft = 0, bloom = 0, buffer = 0, held = 0, chain = 0, recoil = 0, attackAge = 10)
            self.emit('equip', actor = a['id'], weapon = W[i]['id'])
    def combat(self, a, cmd, dt = DT):
        if self.duel and self.duel.phase != 'fight':
            return
        if a.get('awaitingEntry'):
            return
        for j, s in enumerate(a['slots']):
            s['cooldown'] = max(-dt if j == a['weapon'] and W[j]['kind'] == 'lmg' and cmd.get('fire') else 0, s['cooldown']-dt)
        a['drawLeft'] = max(0, a['drawLeft']-dt)
        a['attackAge'] += dt
        a['recoil'] *= math.exp(-15*dt)
        a['bloom'] = decay_bloom(W[a['weapon']], a['bloom'], dt)
        a['buffer'] = max(0, a['buffer']-dt)
        if cmd.get('select') in (0, 1, 2, 3):
            i = cmd['select']
            self.select(a, KNIFE if i >= 2 else a['kit'][i] if i < len(a['kit']) else -1)
        if cmd.get('cycle') in (-1, 1):
            eq = a['kit']+[KNIFE]
            self.select(a, eq[(eq.index(a['weapon'])+cmd['cycle'])%len(eq)])
        i = a['weapon']
        w = W[i]
        s = a['slots'][i]
        a['chain'] = expire_chain(w, a['chain'], a['attackAge'])
        a['held'] = a['held']+dt if cmd.get('fire') and not a['reloadLeft'] and not a['drawLeft'] else max(0, a['held']-dt*3)
        if a['reloadLeft'] > 0 and w.get('reloadPerShell'):
            before = a['reloadLeft']
            end = w['reloadEnd']
            per = w['reloadPerShell']
            if before > end+1e-8 and s['ammo'] > 0 and (cmd.get('press') or cmd.get('fire')) and not cmd.get('reload'):
                a['reloadLeft'] = end
                a['buffer'] = end+.11
                self.emit('reload-stage', actor = a['id'], weapon = w['id'], stage = 3)
            else:
                a['reloadLeft'] = max(0, before-dt)
                if before > a['reloadTotal']-w['reloadStart']+1e-8 and a['reloadLeft'] <= a['reloadTotal']-w['reloadStart']+1e-8:
                    self.emit('reload-stage', actor = a['id'], weapon = w['id'], stage = 1)
                missing = min(w['mag']-s['ammo'], s['reserve'])
                threshold = end+(missing-1)*per
                if missing > 0 and before > threshold+1e-8 and a['reloadLeft'] <= threshold+1e-8 and before > end+1e-8:
                    s['ammo'] += 1
                    s['reserve'] -= 1
                    self.emit('reload-stage', actor = a['id'], weapon = w['id'], stage = 2)
                    if min(w['mag']-s['ammo'], s['reserve']) == 0:
                        self.emit('reload-stage', actor = a['id'], weapon = w['id'], stage = 3)
                if not a['reloadLeft']:
                    self.emit('loaded', actor = a['id'], weapon = w['id'])
        elif a['reloadLeft'] > 0:
            before = a['reloadLeft']
            a['reloadLeft'] = max(0, before-dt)
            for stage, at in enumerate((.28, .68, .88), 1):
                if before > w['reload']*(1-at) >= a['reloadLeft']:
                    self.emit('reload-stage', actor = a['id'], weapon = w['id'], stage = stage)
            if not a['reloadLeft']:
                n = min(w['mag']-s['ammo'], s['reserve'])
                s['ammo'] += n
                s['reserve'] -= n
                self.emit('loaded', actor = a['id'], weapon = w['id'])
        if (cmd.get('reload') or a['auto'] and not s['ammo'] and s['cooldown'] <= 0) and not a['reloadLeft'] and not a['drawLeft'] and s['reserve'] and s['ammo'] < w['mag']:
            a['reloadLeft'] = a['reloadTotal'] = w['reloadStart']+min(w['mag']-s['ammo'], s['reserve'])*w['reloadPerShell']+w['reloadEnd'] if w.get('reloadPerShell') else w['reload']
            a['buffer'] = 0
            self.emit('reload', actor = a['id'], weapon = w['id'])
        if not w['auto'] and cmd.get('press') and 0 < s['cooldown'] <= .10 and not a['reloadLeft'] and not a['drawLeft']:
            a['buffer'] = .11
        if a['reloadLeft'] or a['drawLeft'] or s['cooldown'] > 1e-8 or not (cmd.get('fire') or cmd.get('press') if w['auto'] else cmd.get('press') or a['buffer'] > 0):
            return
        a['buffer'] = 0
        if i != KNIFE and not s['ammo']:
            s['cooldown'] = .24
            self.emit('empty', actor = a['id'], weapon = w['id'])
            return
        shot_yaw = a['yaw']
        shot_pitch_angle = a['pitch']
        chain = resume_chain(w, a['chain'], a['attackAge'])
        shot_yaw, shot_pitch_angle = spray_angles(shot_yaw, shot_pitch_angle, w, a, cmd.get('ads', False), chain)
        if a['bot'] and 'aiYaw' in cmd:
            shot_yaw += cmd['aiYaw']
            shot_pitch_angle = clamp(shot_pitch_angle+cmd['aiPitch'], -1.48, 1.48)
            if a['team']:
                friends = [p for p in self.actors.values() if p is not a and p['team'] == a['team'] and p['hp'] > 0 and p['connected']]
                if cast(self.map, friends, eye(a), direction(shot_yaw, shot_pitch_angle), min(w['range'], cmd['aiDistance']+1))['target']:
                    return
                if w.get('blast') and a['observed'] and any(dist(p, a['observed']) < w['blast'] for p in friends):
                    return
            record_shot(a['combatState'], w, a['role'], cmd['aiPause'])
        a['quiet'] = 0
        if i != KNIFE:
            s['ammo'] -= 1
        a['shots'] += 1
        a['chain'] = chain + 1
        s['cooldown'] = (min(0, s['cooldown']) if w['kind'] == 'lmg' else 0)+interval(w, a['held'], cmd.get('ads', False))
        a.update(fired = True, protect = a['protect'] if a['team'] else 0, attackAge = 0, attackVariant = 1-a['attackVariant'], recoil = min(1, a['recoil']+.6))
        ads = cmd.get('ads', False)
        spread = dispersion(w, a, ads, a['bloom'])*steady(w, a['held'])
        a['bloom'] = add_bloom(w, a['bloom'])
        o = eye(a)
        d = direction(shot_yaw, shot_pitch_angle, 0 if w['kind'] == 'shotgun' else movement_penalty(w, a, ads) if w.get('blast') else spread)
        targets = [p for p in self.actors.values() if p is not a]
        if w.get('blast'):
            rid =f'{a["id"]}-{self.eventid+1}'
            self.rockets.append(dict(id = rid, actor = a, pos = o, d = d, remaining = w['range'], weapon = w))
            self.emit('launch', actor = a['id'], inputSeq = a['ack'], actorGen = a['gen'], weapon = w['id'], shotChain = a['chain'], shotHeld = a['held'], shotAds = bool(ads), origin = o, direction = d, projectileId = rid)
            return
        total = 0
        h = cast_shot(self.map, targets, o, d, w)
        rep = h
        if i == KNIFE and not h['target']:
            for offset in (-.14, .14, -.26, .26):
                candidate = cast(self.map, targets, o, direction(shot_yaw+offset, shot_pitch_angle), w['range'])
                if candidate['target'] and (not h['target'] or candidate['distance'] < h['distance']):
                    h = candidate
            rep = h
        rays = [(d, h)]
        if w['kind'] == 'shotgun':
            for k in range(8):
                ang = k*math.pi/4
                r = spread*(.78 if k%2 else 1)
                v = direction(shot_yaw+math.cos(ang)*r, shot_pitch_angle+math.sin(ang)*r)
                rays.append((v, cast_shot(self.map, targets, o, v, w)))
        groups = {}
        for _, h in rays:
            if h['target']:
                amount = shot_damage(w, h)
                key = h['target']['id']
                g = groups.setdefault(key, [0, h, False])
                g[0] += amount
                g[2] = g[2] or bool(h.get('penetrations')) and amount > 0
                if h['part']['zone'] == 'head':
                    g[1] = h
        eliminated = []
        confirmed = []
        head = False
        head_kill = False
        wallbang_kill = False
        for amount, h, wallbang in groups.values():
            victim = h['target']
            got = self.hurt(a, victim, amount, w, wallbang = wallbang)
            total += got
            if got:
                rep = h
                confirmed.append([v+(o[i]-v)*.035/max(.035, h['distance']) for i, v in enumerate(h['point'])])
                head = head or (i != KNIFE and h['part']['zone'] == 'head')
                if victim['hp'] == 0:
                    wallbang_kill = wallbang_kill or wallbang
                    eliminated.append(victim['nick'])
                    head_kill = head_kill or (i != KNIFE and h['part']['zone'] == 'head')
        if total:
            a['hits'] += 1
        extra = {'pelletHits': [dict(direction = v, hit = self.wirehit(h)) for v, h in rays]} if w['kind'] == 'shotgun' else {}
        self.emit('shot', actor = a['id'], inputSeq = a['ack'], actorGen = a['gen'], weapon = w['id'], shotChain = a['chain'], shotHeld = a['held'], shotAds = bool(ads), origin = o, direction = d, hit = self.wirehit(rep), damage = total, confirmedKind = 'kill' if eliminated else ('head' if head else 'body') if total else None, eliminated = eliminated, headKill = head_kill, wallbangKill = wallbang_kill, multi = a['multi'], streak = a['streak'], confirmedImpacts = confirmed, **extra)
    @staticmethod
    def wirehit(h):
        return {**h, 'target': h['target']['id'] if h['target'] else None}
    def projectiles(self):
        for q in self.rockets[:]:
            a = q['actor']
            w = q['weapon']
            step = min(q['remaining'], w['projectileSpeed']*TICK)
            h = cast(self.map, [p for p in self.actors.values() if p is not a], q['pos'], q['d'], step, ROCKET_RADIUS)
            q['remaining'] -= step
            if h['world'] or h['target'] or q['remaining'] <= 1e-6:
                total = 0
                eliminated = []
                confirmed = []
                for p in [a, *[b for b in self.actors.values() if b is not a]]:
                    if p['hp'] > 0:
                        amount = splash(self.map, h, p, w)*(.65 if p is a else 1)
                        got = self.hurt(a, p, amount, w, p is a, impact=h['point'])
                        if got and p is not a:
                            total += got
                            confirmed.append([p['x'], p['y']+p['height']*.60, p['z']])
                            if p['hp'] == 0:
                                eliminated.append(p['nick'])
                        if got:
                            knock(p, h['point'], amount, w)
                if total:
                    a['hits'] += 1
                self.emit('impact', actor = a['id'], weapon = w['id'], origin = q['pos'], direction = q['d'], projectileId = q['id'], hit = self.wirehit(h), damage = total, confirmedKind = 'kill' if eliminated else 'body' if total else None, eliminated = eliminated, multi = a['multi'], streak = a['streak'], confirmedImpacts = confirmed)
                self.rockets.remove(q)
            else:
                q['pos'] = h['point']
    def traffic(self, a):
        return [o for o in self.actors.values() if o is not a and o['hp'] > 0 and (a['team'] and o['team'] == a['team'] or dist(a, o) < 1.25 and abs(o['y']-a['y']) < 1)]
    def path(self, a, b, threat = None):
        return self.tactical.route(a, b, self.traffic(a), threat, a.get('navAvoid') if a.get('navAvoidLeft', 0) > 0 else None)
    def plan(self, a, b, threat = None):
        if b is None:
            return False
        a['aiGoal'] = {k: b[k] for k in ('x', 'y', 'z')}
        a['path'] = self.path(a, b, threat)
        a['navDestination'] = a['path'][-1] if a['path'] else None
        a['navExpansions'] = self.tactical.expansions
        a['planWait'] = AI['pathRetrySeconds']
        return bool(a['path'])
    def cover(self, a, t):
        result = self.tactical.cover(a, t, self.traffic(a), lambda n, t: not ai_visible(self.map, [n['x'], n['y']+1.45, n['z']], eye(t)), a['brain'] == 'RETREAT', a['navAvoid'] if a['navAvoidLeft'] > 0 else None)
        a['navCover'] = result[1] if result else None
        if result:
            self.plan(a, result[0], t)
        else:
            a.update(path = [], aiGoal = None, navDestination = None, planWait = AI['pathRetrySeconds'])
    def follow(self, a, shortcut = False):
        while a['path'] and reached(a, a['path'][0]):
            a['path'].pop(0)
        a['navShortcut'] -= TICK
        if shortcut and a['navShortcut'] <= 0 and len(a['path']) > 2:
            a['navShortcut'] = AI['navigation']['shortcutSeconds']
            first, second, n = a['path'][: 3]
            if abs(a['y']-n['y']) < .05 and abs(first['y']-n['y']) < .05 and abs(second['y']-n['y']) < .05 and dist(a, n) < AI['navigation']['shortcutMax'] and nav_traversable(self.map, a, n):
                del a['path'][: 2]
        return a['path'][0] if a['path'] else None
    def recover_route(self, a, n):
        a.update(navAvoid = n, navAvoidLeft = 4, navRecoveries = a['navRecoveries']+1, path = [], aiGoal = None, navDestination = None, planWait = 0, think = 0)
    def ai(self, a):
        reaction, error, speed, _ = DIFF[self.settings['difficulty']]
        profile = AI['difficulty'][self.settings['difficulty']]
        a['adaptWait'] = max(0, a['adaptWait']-TICK)
        a['radioWait'] = max(0, a['radioWait']-TICK)
        a['weaponThink'] = max(0, a['weaponThink']-TICK)
        a['think'] -= TICK
        a['scan'] -= TICK
        a['trackAge'] = a.get('trackAge', 0) + TICK
        a['reaction'] -= TICK
        a['memory'] = max(0, a['memory']-TICK)
        a['coverCooldown'] -= TICK
        a['heldState'] += TICK
        a['planWait'] = max(0, a['planWait']-TICK)
        a['navAvoidLeft'] = max(0, a['navAvoidLeft']-TICK)
        a['navMoveWait'] = max(0, a['navMoveWait']-TICK)
        live = self.actors.get(a['target'])
        if a['target'] is not None and (live is None or live['hp'] <= 0 or live['protect'] > 0 or not live['connected'] or live['gen'] != a['observedGen']):
            a.update(target = None, observed = None, observedGen = None, pendingTarget = None, pendingGen = None, seen = False, scan = 0, think = 0)
            reset_combat(a['combatState'])
        if a['memory'] <= 0:
            a.update(lastKnown = None, stimulus = None, arrived = False)
        o = eye(a)
        def see(b):
            return b is not None and b is not a and b['hp'] > 0 and b['protect'] <= 0 and b['connected'] and (not a['team'] or a['team'] != b['team']) and dist(a, b) < profile['vision'] and in_view(a['yaw'], b['x']-a['x'], b['z']-a['z'], profile['fov']) and ai_visible(self.map, o, [b['x'], b['y']+b['height']*.66, b['z']])
        if a['scan'] <= 0 and self.aiScans > 0:
            self.aiScans -= 1
            a['scan'] = AI['scanSeconds']
            ranked = []
            t = None
            a['threats'] = 0
            fx, fz = -math.sin(a['yaw']), -math.cos(a['yaw'])
            cone = math.cos(profile['fov']/2)
            for b in self.actors.values():
                if b is a or b['hp'] <= 0 or b['protect'] > 0 or not b['connected'] or a['team'] and a['team'] == b['team']:
                    continue
                dx, dz = b['x']-a['x'], b['z']-a['z']
                d = math.hypot(dx, dz)
                if d >= profile['vision'] or fx*dx+fz*dz < d*cone:
                    continue
                allies = sum(ally is not a and ally['bot'] and ally['team'] == a['team'] and ally['hp'] > 0 and ally['target'] == b['id'] for ally in self.actors.values()) if a['team'] else 0
                ranked.append((d-(4 if b['id'] == a['target'] else 0)+2.2*allies, b))
            ranked.sort(key = lambda item: item[0])
            for _, b in ranked:
                if ai_visible(self.map, o, [b['x'], b['y']+b['height']*.66, b['z']]):
                    a['threats'] += 1
                    if t is None:
                        t = b
                    if a['threats'] >= AI['maxKnownThreats']:
                        break
            if t and t['id'] != a['target']:
                if a['pendingTarget'] != t['id'] or a['pendingGen'] != t['gen']:
                    a.update(pendingTarget = t['id'], pendingGen = t['gen'])
                    t = None
                else:
                    a.update(pendingTarget = None, pendingGen = None)
            else:
                a.update(pendingTarget = None, pendingGen = None)
            if t:
                track_visible(a, t, t['id'] == a['target'] and t['gen'] == a['observedGen'])
            if (t['id'] if t else None) != a['target']:
                a['reaction'] = reaction*random.uniform(.85, 1.15)
                a['target'] = t['id'] if t else None
                a['think'] = 0
                reset_combat(a['combatState'])
                a['aimHead'] = random.random() < profile['head']
            if t:
                if a['adaptWait'] <= 0:
                    observe_encounter(a['adaptation'], dist(a, t), a['threats'])
                    a['adaptWait'] = AI['adaptation']['interval']
                a['observed'] = {k: t[k] for k in ('x', 'y', 'z', 'height')}
                a['observedGen'] = t['gen']
                a['lastKnown'] = a['observed']
                a['memory'] = a['memoryTotal'] = profile['memory']
                a['stimulus'] = 'vision'
                a['arrived'] = False
                if a['team'] and a['radioWait'] <= 0:
                    a['radioWait'] = AI['combat']['radioSeconds']
                    for ally in self.actors.values():
                        if ally['bot'] and accept_radio(ally, a['observed'], a):
                            ally['radioReceived'] += 1
                            ally['think'] = 0
            else:
                a.update(observed = None, observedGen = None)
        live = self.actors.get(a['target'])
        t = a['observed']
        sight = t is not None and live is not None and live['hp'] > 0 and live['gen'] == a['observedGen'] and live['protect'] <= 0 and live['connected']
        a['seen'] = sight
        if not sight:
            a['adaptation']['confidence'] = max(0, a['adaptation']['confidence']-TICK/AI['adaptation']['decaySeconds'])
        if a['think'] <= 0 and self.aiPlans > 0:
            self.aiPlans -= 1
            a['think'] = AI['decisionSeconds']+a['color']*.006
            old = a['brain']
            if sight and a['weaponThink'] <= 0 and not a['reloadLeft'] and not a['drawLeft']:
                d = dist(a, t)
                a['weaponThink'] = random.uniform(.65, 1)
                def weapon_score(i):
                    w = W[i]
                    slot = a['slots'][i]
                    if i == KNIFE:
                        return 5 if d < 1.8 else -12
                    if not slot['ammo'] and not slot['reserve']:
                        return -100
                    if d > w['range'] or w.get('blast') and d < 5:
                        return -90
                    return 8-abs(d-ideal_distance(w, a['role']))/(2 if w['kind'] == 'shotgun' else 5)+(1 if slot['ammo'] else -3)+(1.2 if i == a['weapon'] else 0)
                self.select(a, max(a['kit']+[KNIFE], key = weapon_score))
            w = W[a['weapon']]
            slot = a['slots'][a['weapon']]
            knife = w['kind'] == 'knife'
            a['adaptDistance'], a['adaptCover'] = adaptation_bias(a['adaptation'], profile)
            state = dict(role = a['role'], riskAwareness = profile['riskAwareness'], adaptCover = a['adaptCover'], hp = a['hp'], armor = a['armor'], ammo = 1 if knife else slot['ammo']/max(1, w['mag']), reserve = slot['reserve'], usable = knife or slot['ammo'] > 0, reloading = a['reloadLeft'] > 0, visible = sight, threats = a['threats'], memory = confidence(a['memory'], a['memoryTotal']), arrived = a['arrived'], retreatReady = a['coverCooldown'] <= 0)
            a['brain'] = choose_action(state, old, a['heldState'])
            brain = a['brain']
            if brain != old:
                a.update(heldState = 0, path = [], aiGoal = None, navDestination = None, navCover = None, planWait = 0)
                a['navProgress']['id'] = -1
            if brain in ('COVER', 'RETREAT') and sight:
                if not a['path'] and a['planWait'] <= 0:
                    if not a['navDestination'] or not reached(a, a['navDestination']) or a['navCover'] is not True:
                        self.cover(a, t)
                    if brain == 'RETREAT':
                        a['coverCooldown'] = 3
            elif brain == 'INVESTIGATE' and a['lastKnown']:
                goal = a['radioGoal'] if a['stimulus'] == 'radio' else a['lastKnown']
                if not a['path'] and a['navDestination'] and reached(a, a['navDestination']) and a['aiGoal'] and dist(a['aiGoal'], goal) <= 1.5:
                    a['arrived'] = True
                elif a['planWait'] <= 0 and (not a['path'] or not a['aiGoal'] or dist(a['aiGoal'], goal) > 1.5):
                    self.plan(a, goal)
            elif brain == 'SEARCH' and a['lastKnown']:
                if not a['path'] and a['planWait'] <= 0:
                    p = a['lastKnown']
                    self.plan(a, dict(x = p['x']+random.uniform(-3, 3), y = p['y'], z = p['z']+random.uniform(-3, 3)))
            elif brain == 'PATROL':
                if not a['path'] and a['planWait'] <= 0:
                    n = self.tactical.patrol(a, self.traffic(a), a['navRecent'], random.random)
                    if n and self.plan(a, n):
                        a['navRecent'] = (a['navRecent']+[n])[-AI['navigation']['recentGoals']:]
                    else:
                        a['planWait'] = AI['pathRetrySeconds']
            elif brain == 'RELOAD':
                a['path'] = []
        cmd = {}
        w = W[a['weapon']]
        path_node = None
        cs = a['combatState']
        cp = combat_profile(w)
        pause = profile['pause']
        if w['kind'] != 'knife' and not a['slots'][a['weapon']]['ammo'] and not a['slots'][a['weapon']]['reserve']:
            self.select(a, next((i for i in a['kit']+[KNIFE] if i != a['weapon'] and (i == KNIFE or a['slots'][i]['ammo'] or a['slots'][i]['reserve'])), KNIFE))
            w = W[a['weapon']]
            cp = combat_profile(w)
        elif sight and w['kind'] == 'launcher' and dist(a, t) < 5:
            alternative = next((i for i in a['kit'] if i != a['weapon'] and (a['slots'][i]['ammo'] or a['slots'][i]['reserve'])), None)
            if alternative is not None:
                self.select(a, alternative)
                w = W[a['weapon']]
                cp = combat_profile(w)
        if sight and a['brain'] == 'ENGAGE':
            d = dist(a, t)
            lead = track_time(a['trackAge'], profile['reaction'], w['kind'])
            yaw = math.atan2(a['x'] - t['x'] - a.get('trackX', 0) * lead, a['z'] - t['z'] - a.get('trackZ', 0) * lead)
            pitch = math.atan2(t['y']+t['height']*(.92 if a['aimHead'] else .65)-o[1], max(.05, d))
            a['yaw'] = aim_step(a['yaw'], yaw, profile['yawRate'], TICK)
            a['pitch'] = aim_step(a['pitch'], pitch, profile['pitchRate'], TICK)
            ideal = ideal_distance(w, a['role'])*(1 if w['kind'] == 'knife' else a['adaptDistance'])
            cmd.update(forward = d > ideal+2, back = d < ideal-1.5 and a['weapon'] != KNIFE, left = math.sin(self.tick*.045+a['color']) > 0 and a['weapon'] != KNIFE, right = math.sin(self.tick*.045+a['color']) <= 0 and a['weapon'] != KNIFE, shift = True, crouch = w['kind'] in ('sniper', 'lmg') and d > 12, ads = True)
            # Check proposed movement at 8 Hz; a blocked strafe/advance uses the graph, not a teleport.
            if a['navMoveWait'] <= 0:
                a['navMoveWait'] = .125
                f = int(cmd['forward'])-int(cmd['back'])
                side = int(cmd['right'])-int(cmd['left'])
                length = math.hypot(f, side) or 1
                dx = (side*math.cos(a['yaw'])-f*math.sin(a['yaw']))/length
                dz = (-f*math.cos(a['yaw'])-side*math.sin(a['yaw']))/length
                n = dict(x = a['x']+dx*.75, y = a['y'], z = a['z']+dz*.75)
                y = nav_surface(self.map, n['x'], n['z'], a['y'])
                n['y'] = y if y is not None else a['y']
                a['navMoveOK'] = y is not None and nav_traversable(self.map, a, n)
            if not a['navMoveOK']:
                if self.aiPlans > 0 and a['planWait'] <= 0 and (not a['path'] or not a['aiGoal'] or dist(a['aiGoal'], t) > 2):
                    self.aiPlans -= 1
                    self.plan(a, t)
                path_node = self.follow(a)
                cmd.update(forward = False, back = False, left = False, right = False)
                if path_node:
                    dx = path_node['x']-a['x']
                    dz = path_node['z']-a['z']
                    f = -dx*math.sin(a['yaw'])-dz*math.cos(a['yaw'])
                    side = dx*math.cos(a['yaw'])-dz*math.sin(a['yaw'])
                    n = math.hypot(f, side) or 1
                    cmd.update(forward = f/n > .38, back = f/n < -.38, right = side/n > .38, left = side/n < -.38)
            hold = cp[5] and a['reaction'] <= 0 and cs['rest'] <= 0 and d <= w['range']
            stable = math.hypot(a['vx'], a['vz']) <= R['accuracyThreshold']*R['sprint']*mobility(w, True, a['vest'])
            if hold:
                cmd.update(forward = False, back = False, left = False, right = False)
                if not stable and a['grounded']:
                    f = a['vx']*math.sin(a['yaw'])+a['vz']*math.cos(a['yaw'])
                    side = -a['vx']*math.cos(a['yaw'])+a['vz']*math.sin(a['yaw'])
                    n = math.hypot(f, side) or 1
                    cmd.update(forward = f/n > .38, back = f/n < -.38, right = side/n > .38, left = side/n < -.38)
            ready = a['reaction'] <= 0 and d <= w['range'] and not(w.get('blast') and d < 5) and not a['reloadLeft'] and not a['drawLeft']
            aligned = abs(math.atan2(math.sin(yaw-a['yaw']), math.cos(yaw-a['yaw']))) < cp[4] and abs(pitch-a['pitch']) < cp[4]
            trigger = update_combat(cs, w, a['role'], error, TICK, ready, aligned, random.random, profile, d)
            if trigger and (not cp[5] or stable) and a['slots'][a['weapon']]['cooldown'] <= TICK and (a['weapon'] == KNIFE or a['slots'][a['weapon']]['ammo'] > 0) and see(live):
                cmd.update(fire = True, press = True, aiYaw = cs['biasYaw'], aiPitch = shot_pitch(cs), aiDistance = d, aiPause = pause)

        else:
            update_combat(cs, w, a['role'], error, TICK, False, False, random.random, profile)
            path_node = self.follow(a, a['brain'] in ('PATROL', 'INVESTIGATE', 'SEARCH'))
            if path_node:
                # Nearby traffic avoidance only, with a verified physical connector.
                n = path_node
                dx, dz = n['x']-a['x'], n['z']-a['z']
                length = math.hypot(dx, dz) or 1
                sx = sz = 0
                for o in self.actors.values():
                    if o is a or o['hp'] <= 0 or abs(o['y']-a['y']) > 1:
                        continue
                    dd = dist(a, o)
                    if .01 < dd < 1.25:
                        sx += (a['x']-o['x'])/dd*(1.25-dd)
                        sz += (a['z']-o['z'])/dd*(1.25-dd)
                if sx or sz:
                    q = dict(x = a['x']+dx/length+sx*.65, y = a['y'], z = a['z']+dz/length+sz*.65)
                    y = nav_surface(self.map, q['x'], q['z'], a['y'])
                    q['y'] = y if y is not None else a['y']
                    if y is not None and abs(y-a['y']) <= R['step'] and nav_traversable(self.map, a, q):
                        n = q
                a['yaw'] = math.atan2(a['x']-n['x'], a['z']-n['z'])
                cmd['forward'] = True
            elif a['lastKnown']:
                yaw = math.atan2(a['x']-a['lastKnown']['x'], a['z']-a['lastKnown']['z'])
                a['yaw'] += clamp(math.atan2(math.sin(yaw-a['yaw']), math.cos(yaw-a['yaw'])), -5*TICK, 5*TICK)
            cmd['reload'] = a['brain'] == 'RELOAD' or a['slots'][a['weapon']]['ammo'] < w['mag']*.3
        if track_progress(a['navProgress'], a, path_node, TICK, a['grounded'] and any(cmd.get(k) for k in ('forward', 'back', 'left', 'right'))):
            self.recover_route(a, path_node)
            cmd.update(forward = False, back = False, left = False, right = False)
        return cmd, speed
    def step(self):
        self.tick += 1
        if self.ended:
            self.restart -= TICK
            return
        if self.prepare > 0:
            self.prepare = max(0, self.prepare-TICK)
            if self.prepare < 1e-8:
                self.prepare = 0
            for a in self.actors.values():
                while a['queue']:
                    a['ack'] = a['queue'].popleft()['seq']
            return
        if any(a.get('awaitingEntry') for a in self.actors.values()) and not any(
                not a['bot'] and a['connected'] and not a.get('awaitingEntry') for a in self.actors.values()):
            return
        if self.duel:
            # Freeze the round during a reconnect. A dropped socket is not an elimination.
            self.duel.waiting = any(not a['connected'] or a.get('awaitingEntry') for a in self.actors.values())
            if self.duel.waiting:
                for actor in self.actors.values():
                    while actor['queue']:
                        actor['ack'] = actor['queue'].popleft()['seq']
                return
            if self.duel.advance(self):
                return
            self.left = self.duel.fight_timer
        else:
            self.left = max(0, self.left-TICK)
        self.aiScans = AI['maxServerScans']
        self.aiPlans = 2
        for a in self.actors.values():
            if not a['connected'] or a.get('awaitingEntry'):
                continue
            if a['hp'] <= 0:
                a['respawn'] = max(1e-4 if self.duel else 0, a['respawn'] - TICK)
                if not self.duel and a['respawn'] <= 1e-8:
                    self.spawn(a)
                continue
            update_protection(self, a)
            if not a['hp']:
                continue
            regenerate(a, TICK)
            if a['bot']:
                cmd, scale = self.ai(a)
            else:
                cmd = a['queue'].popleft() if a['queue'] else {}
                scale = 1
                if cmd:
                    a['ack'] = cmd['seq']
                    a['yaw'] = cmd['yaw']
                    a['pitch'] = cmd['pitch']
                    a['auto'] = cmd.get('auto', True)
            for k in range(R['fixedHz']//R['netHz']):
                if a['hp'] <= 0:
                    break
                was_grounded = a['grounded']
                vy = a['vy']
                x, z = a['x'], a['z']
                move(a, cmd if k == 0 else {**cmd, 'jump': False}, self.map, mobility(W[a['weapon']], cmd.get('ads', False), a['vest'])*scale)
                if a['protect'] > 0 and (not in_base(a) if a['team'] else
                        abs(a['x']-x)+abs(a['z']-z) > 1e-7 or not a['grounded']):
                    a['protect'] = 0
                    a['inSpawn'] = False
                a['stepCooldown'] = max(0, a.get('stepCooldown', 0)-DT)
                a['audioLandCooldown'] = max(0, a.get('audioLandCooldown', 0)-DT)
                speed = math.hypot(a['vx'], a['vz'])
                distance = math.hypot(a['x']-x, a['z']-z)
                mode = 'crouch' if a['moveMode'] == 'crouch' or cmd.get('crouch') else 'run'
                stride = R['crouchStride'] if mode == 'crouch' else R['runStride']
                if not a['grounded']:
                    a['audioFall'] = max(a.get('audioFall', 0), -a['vy'])
                    a['step'] = 0
                elif not was_grounded:
                    strength = max(a.get('audioFall', 0), -vy)
                    a['audioFall'] = 0
                    a['step'] = 0
                    a['stepCooldown'] = max(a['stepCooldown'], .18)
                    if strength >= max(2.6, R['landingSoundMin']) and a['audioLandCooldown'] <= 0:
                        a['audioLandCooldown'] = .30
                        self.emit('land', actor = a['id'], origin = [a['x'], a['y'], a['z']], strength = clamp(strength/R['landingSoundFull'], .15, 1))
                elif is_walking(cmd) or speed < R['stepMinSpeed'] or not distance or distance > max(.25, speed*DT*2+.04):
                    a['step'] = 0
                    a['stepMode'] = mode
                else:
                    if a.get('stepMode') != mode:
                        a['step'] = 0
                        a['stepMode'] = mode
                    a['step'] = min(stride, a['step']+distance)
                    if a['step'] >= stride and a['stepCooldown'] <= 0:
                        a['step'] = 0
                        a['stepCooldown'] = .42 if mode == 'crouch' else .22
                        self.emit('step', actor = a['id'], origin = [a['x'], a['y'], a['z']], mode = mode)
                self.combat(a, cmd if k == 0 else {**cmd, 'press': False, 'reload': False, 'select': None, 'cycle': 0})
        self.projectiles()
        if self.duel:
            self.duel.resolve(self)
            return
        top = max(self.scores.values()) if self.settings['mode'] == 'tdm' else max((a['kills'] for a in self.actors.values()), default = 0)
        scores = list(self.scores.values()) if self.settings['mode'] == 'tdm' else [a['kills'] for a in self.actors.values()]
        decision = match_decision(scores, self.left, self.settings['limit'], self.options['overtime'], self.extra)
        if decision.get('extra'):
            self.extra = True
            self.left = OVERTIME_SECONDS
        if decision['end']:
            self.ended = True
            self.reason = decision['reason']
            self.winner = ([t for t in self.scores if self.scores[t] == top] if self.settings['mode'] == 'tdm' else [a['id'] for a in self.actors.values() if (a['kills'] == top if self.options['overtime'] else (a['kills'], -a['deaths']) == max((p['kills'], -p['deaths']) for p in self.actors.values()))])
            self.emit('match.end', winner = self.winner)
    def snapshot_shared(self):
        return build_shared_snapshot(self)

    def snapshot(self, id, shared = None):
        a = self.actors.get(id)
        return {**(self.snapshot_shared() if shared is None else shared), 'ack': a['ack'] if a else 0, 'slots': a['slots'] if a else []}
