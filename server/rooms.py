"""Room lifecycle, host permissions, reconnect tokens and bounded input queues."""
import asyncio, json, secrets, time, math
from collections import deque
from .match import Match, MAPS, DIFF, valid_kit, num
from .outbox import Outbox
from .match_rules import match_options
from .gameplay.duel import ARENAS, TARGET, DEFAULT_ROUND_SECONDS

def settings(data):
    if not isinstance(data, dict):
        data = {}
    mode = data.get('mode') if data.get('mode') in ('ffa', 'tdm') else 'ffa'
    def integer(k, default, lo, hi):
        return max(lo, min(hi, int(num(data.get(k), default))))
    size = integer('duelSize', 0, 0, 2) if mode == 'tdm' else 0
    capacity = size*2 or (6 if mode == 'tdm' else integer('maxPlayers', 8, 2, 9))
    choices = ARENAS if size else MAPS
    arena = data.get('map')
    if not isinstance(arena, str) or arena not in choices:
        arena = next(iter(choices))
    duel_rounds = integer('duelRounds', TARGET, 1, 30)
    round_seconds = integer('roundSeconds', DEFAULT_ROUND_SECONDS, 60, 600)
    opts = match_options(dict(mode=mode, duelSize=size, overtime=data.get('overtime')))
    return dict(mode=mode, duelSize=size, map=arena, maxPlayers=capacity,
                bots=integer('bots', 4, 0, capacity-1),
                difficulty=data['difficulty'] if isinstance(data.get('difficulty'), str) and data['difficulty'] in DIFF else 'medium',
                limit=duel_rounds if size else integer('limit', 15, 5, 200),
                seconds=0 if size else integer('seconds', 300, 60, 1800),
                duelRounds=duel_rounds, roundSeconds=round_seconds, **opts)

def name(v, default):
    return ''.join(c for c in v if c.isprintable()).strip()[: 24] or default if isinstance(v, str) else default
class Room:
    def __init__(self, id, host, msg):
        self.id = id
        self.name = name(msg.get('name'), 'Arena LAN')
        self.host = host
        self.settings = settings(msg.get('settings'))
        self.members = {}
        self.match = None
        self.chat = deque(maxlen = 60)
        self.chat_seq = 0
    def connected_count(self):
        return sum(1 for m in self.members.values() if m['connected'])
    def duo_plan(self, entrant, code):
        # Reserve the second seat of a private pair among active lobby members, without publishing the code.
        groups, singles = {}, []
        active_items = [(k, v.get('pair')) for k, v in self.members.items() if v['connected'] and k != entrant]
        for member, key in active_items + [(entrant, code)]:
            if key:
                groups.setdefault(key, []).append(member)
            else:
                singles.append(member)
        if len(groups)*2 + len(singles) > 4 or any(len(pair) > 2 for pair in groups.values()):
            return None
        teams = ('blue', 'red')
        plan = {user: teams[i] for i, pair in enumerate(groups.values()) for user in pair}
        counts = {t: sum(1 for side in plan.values() if side == t) for t in teams}
        for user in singles:
            side = 'blue' if counts['blue'] <= counts['red'] and counts['blue'] < 2 else 'red'
            if counts[side] >= 2:
                side = 'blue' if side == 'red' and counts['blue'] < 2 else None
            if side is None:
                return None
            plan[user] = side
            counts[side] += 1
        return plan

    def waiting_pair(self):
        if self.settings['duelSize'] != 2:
            return False
        keys = [m['pair'] for m in self.members.values() if m['connected'] and m.get('pair')]
        return any(keys.count(key) == 1 for key in keys)

    def bot_count(self):
        return min(self.settings['bots'], max(0, self.settings['maxPlayers'] - len(self.members)))
    def can_start(self):
        connected = [m for m in self.members.values() if m['connected']]
        if self.waiting_pair():
            return False
        if self.settings['duelSize'] and len(connected) + self.bot_count() != self.settings['maxPlayers']:
            return False
        if not connected:
            return False
        if self.settings['mode'] == 'ffa':
            return len(connected)+self.bot_count() >= 2
        cap = self.settings['duelSize'] or 3
        counts = {t: sum(m['team'] == t for m in connected) for t in ('blue', 'red')}
        if any(m['team'] not in ('blue', 'red') for m in connected) or any(c > cap for c in counts.values()):
            return False
        active = {m['team'] for m in connected}
        for _ in range(self.bot_count()):
            team = min(counts, key = counts.get)
            counts[team] += 1
            active.add(team)
        return len(active) == 2
    def rebalance_members(self, force_teams = False):
        s = self.settings
        for m in self.members.values():
            if not valid_kit(m['kit'], m['vest'], s['duelSize']):
                m.update(kit = [0, 1], vest = 0)
        if s['mode'] != 'tdm':
            for m in self.members.values():
                m['pair'] = None
                m['team'] = None
            return
        if s['duelSize'] != 2:
            for m in self.members.values():
                m['pair'] = None
        cap = s['duelSize'] or 3
        connected = [m for m in self.members.values() if m['connected']]
        disconnected = [m for m in self.members.values() if not m['connected']]
        counts = {t: sum(m['team'] == t for m in connected) for t in ('blue', 'red')}
        total_counts = {t: sum(m['team'] == t for m in self.members.values()) for t in ('blue', 'red')}
        invalid = (
            force_teams
            or any(m['team'] not in ('blue', 'red') for m in self.members.values())
            or any(c > cap for c in total_counts.values())
            or (len(connected) >= 2 and (s['duelSize'] == 1 or self.bot_count() == 0) and 0 in counts.values())
        )
        if not invalid:
            return
        assigned = {'blue': 0, 'red': 0}
        if s['duelSize'] == 2:
            pairs = {}
            for m in connected:
                if m.get('pair'):
                    pairs.setdefault(m['pair'], []).append(m)
            if len(pairs) <= 2 and all(len(g) <= 2 for g in pairs.values()):
                placed = set()
                for side, group in zip(('blue', 'red'), pairs.values()):
                    for m in group:
                        m['team'] = side
                        assigned[side] += 1
                        placed.add(m['id'])
                for m in connected + disconnected:
                    if m['id'] in placed:
                        continue
                    side = 'blue' if assigned['blue'] <= assigned['red'] and assigned['blue'] < cap else 'red'
                    if assigned[side] >= cap:
                        side = 'blue' if side == 'red' else 'red'
                    m['team'] = side
                    assigned[side] += 1
                return
            for m in self.members.values():
                m['pair'] = None
        for m in connected + disconnected:
            side = 'blue' if assigned['blue'] <= assigned['red'] and assigned['blue'] < cap else 'red'
            if assigned[side] >= cap:
                side = 'blue' if side == 'red' else 'red'
            m['team'] = side
            assigned[side] += 1
    def state(self):
        return dict(t = 'room.state', waitingPair=self.waiting_pair(), roomId = self.id, name = self.name, hostId = self.host, settings = self.settings, botsEffective = sum(a['bot'] for a in self.match.actors.values()) if self.match else self.bot_count(), canStart = self.can_start(), phase = 'playing' if self.match else 'lobby', players = [{k: m[k] for k in ('id', 'nick', 'team', 'kit', 'vest', 'connected')} for m in self.members.values()])
    def team(self, requested = None, exclude = None):
        if self.settings['mode'] != 'tdm':
            return None
        cap = self.settings['duelSize'] or 3
        n = {t: sum(m['team'] == t and m['id'] != exclude and m['connected'] for m in self.members.values()) for t in ('blue', 'red')}
        return requested if isinstance(requested, str) and requested in n and n[requested] < cap else min(n, key = n.get)
RECONNECT_SECONDS = 120
class Hub:
    def __init__(self):
        self.rooms = {}
        self.sessions = {}
        self.sockets = {}
        self.outboxes = {}
        self.network_stats = dict(coalescedSnapshots = 0, slowDisconnects = 0, queuePeakBytes = 0, ticks = 0, lateTicks = 0, maxTickWorkMs = 0)
    async def send(self, ws, msg):
        # This coroutine deliberately has no network await. The writer owns I/O.
        box = self.outboxes.get(ws)
        if box is None:
            box = self.outboxes[ws] = Outbox(ws, self.network_stats)
        box.enqueue(msg)
    def retire(self, ws):
        box = self.outboxes.pop(ws, None)
        if box is not None:
            box.stop()
    async def state(self, r):
        msg = r.state()
        for id in list(r.members):
            if id in self.sockets:
                await self.send(self.sockets[id], msg)
    async def chat_history(self, ws, r):
        await self.send(ws, dict(t = "chat.history", roomId = r.id, messages = list(r.chat)))
    def locate(self, id):
        return next((r for r in self.rooms.values() if id in r.members), None)
    def evict_disconnected_lobby(self, r, max_keep):
        if r.match:
            return
        for uid in [k for k, m in r.members.items() if not m['connected']]:
            if len(r.members) <= max_keep:
                break
            r.members.pop(uid, None)
            self.sessions.pop(uid, None)
        if r.members and r.host not in r.members:
            r.host = next((m['id'] for m in r.members.values() if m['connected']), next(iter(r.members)))
    async def leave(self, id):
        r = self.locate(id)
        if not r:
            return
        r.members.pop(id, None)
        self.sessions.pop(id, None)
        if r.match and r.match.duel and not r.match.ended:
            # Voluntary leave or expiry of the reconnect window breaks the format.
            r.match = None
        if r.match:
            r.match.actors.pop(id, None)
            r.match.rockets = [q for q in r.match.rockets if q['actor']['id'] != id]
        if not r.members:
            self.rooms.pop(r.id, None)
            return
        if r.host == id:
            r.host = next((m['id'] for m in r.members.values() if m['connected']), next(iter(r.members)))
        if not r.match:
            r.rebalance_members()
        await self.state(r)
    async def disconnect(self, id, ws):
        self.retire(ws)
        if self.sockets.get(id) is not ws:
            return
        self.sockets.pop(id, None)
        r = self.locate(id)
        if r:
            m = r.members[id]
            m.update(connected = False, until = time.monotonic()+RECONNECT_SECONDS)
            if r.match and id in r.match.actors:
                a = r.match.actors[id]
                a.update(connected=False, savedHealth=a['hp'], hp=0)
                a['queue'].clear()
            if r.host == id:
                r.host = next((m['id'] for m in r.members.values() if m['connected']), id)
            if not r.match:
                r.rebalance_members()
            await self.state(r)
    async def handle(self, id, ws, msg):
        if self.sockets.get(id) is not ws:
            return id
        t = msg.get('t')
        r = self.locate(id)
        async def err(code):
            await self.send(ws, {'t': 'error', 'code': code})
        if t == 'room.list':
            await self.send(ws, dict(t = t, rooms = [dict(id = r.id, name = r.name, mode = r.settings['mode'], duelSize = r.settings['duelSize'], map = r.settings['map'], players = len(r.members) if r.match else (r.connected_count() or len(r.members)), botsEffective = sum(a['bot'] for a in r.match.actors.values()) if r.match else r.bot_count(), maxPlayers = r.settings['maxPlayers'], phase = 'playing' if r.match else 'lobby') for r in self.rooms.values()]))
            return id
        if t == 'resume':
            token = msg.get('token')
            old = next((k for k, v in self.sessions.items() if isinstance(token, str) and token.isascii() and secrets.compare_digest(v, token)), None)
            rr = self.locate(old)
            if r or not rr or (not rr.members[old]['connected'] and rr.members[old].get('until', 0) < time.monotonic()):
                await err('RESUME_EXPIRED')
                return id
            # A valid private token can replace a stale socket even before its timeout.
            previous = self.sockets.get(old)
            was_connected = rr.members[old]['connected']
            self.sockets.pop(id, None)
            id = old
            self.sockets[id] = ws
            rr.members[id]['connected'] = True
            if previous is not None and previous is not ws:
                self.retire(previous)
                asyncio.create_task(previous.close(code = 4001, reason = 'Session resumed'))
            if not rr.members.get(rr.host, {}).get('connected'):
                rr.host = id
            if not rr.match:
                rr.rebalance_members()
            if rr.match and id in rr.match.actors:
                actor = rr.match.actors[id]
                actor['queue'].clear()
                actor['connected'] = True
                if not was_connected:
                    if 'savedHealth' in actor:
                        actor['hp'] = actor.pop('savedHealth')
                    elif actor.get('awaitingEntry'):
                        actor['hp'] = 100
                    else:
                        actor['respawn'] = .2

            await self.send(ws, dict(t = 'session', id = id, token = self.sessions[id]))
            await self.state(rr)
            await self.chat_history(ws, rr)
            if rr.match:
                await self.send(ws, dict(t = 'room.start', roomId = rr.id, settings = rr.match.settings, matchId = rr.match_id))
            return id
        raw_pair = msg.get('pair')
        pair = (raw_pair.strip().casefold()[:16] or None) if isinstance(raw_pair, str) else None
        from_pair_match = t == 'room.pair'
        if from_pair_match:
            # Match a solo entrant to the fullest waiting 2v2 lobby on this host.
            available = [room for room in self.rooms.values() if not room.match
                         and room.settings['duelSize'] == 2 and room.connected_count() < room.settings['maxPlayers']
                         and room.duo_plan(id, pair) is not None]
            if available:
                t = 'room.join'
                msg = {**msg, 'roomId': max(available, key=lambda room: (bool(pair and any(m['connected'] and m.get('pair') == pair for m in room.members.values())), room.connected_count())).id}
            else:
                t = 'room.create'
                msg = {**msg, 'settings': dict(mode='tdm', duelSize=2, bots=0), 'name': 'Duelo 2v2'}
        if t in ('room.create', 'room.join'):
            if r:
                await err('ALREADY_IN_ROOM')
                return id
            if t == 'room.create':
                if len(self.rooms) >= 16:
                    await err('ROOM_LIMIT')
                    return id
                rid = secrets.token_hex(3)
                r = Room(rid, id, msg)
                self.rooms[rid] = r
            else:
                rid = msg.get('roomId')
                r = self.rooms.get(rid) if isinstance(rid, str) else None
                if r and not r.match and len(r.members) >= r.settings['maxPlayers']:
                    self.evict_disconnected_lobby(r, r.settings['maxPlayers'] - 1)
                if not r or r.match or len(r.members) >= r.settings['maxPlayers']:
                    await err('ROOM_UNAVAILABLE')
                    return id
            kit = msg.get('kit')
            vest = msg.get('vest', 0)
            kit, vest = (kit, vest) if valid_kit(kit, vest, r.settings['duelSize']) else ([0, 1], 0)
            team = r.team(None if r.settings['duelSize'] else msg.get('team'))
            if r.settings['duelSize'] == 2:
                plan = r.duo_plan(id, pair)
                if plan is None and not from_pair_match and pair is not None:
                    pair = None
                    plan = r.duo_plan(id, None)
                if plan is None:
                    await err('PAIR_FULL')
                    return id
                for user, member in r.members.items():
                    if user in plan:
                        member['team'] = plan[user]
                team = plan[id]
            else:
                pair = None
            r.members[id] = dict(pair=pair, id = id, nick = name(msg.get('nick'), 'Jogador'), team = team, kit = kit, vest = vest, connected = True)
            r.rebalance_members()
            token = secrets.token_urlsafe(24)
            self.sessions[id] = token
            await self.send(ws, dict(t = 'session', id = id, token = token))
            await self.state(r)
            await self.chat_history(ws, r)
            return id
        if not r:
            await err('ROOM_REQUIRED')
            return id
        if t == 'room.leave':
            await self.leave(id)
            await self.send(ws, dict(t = 'room.left'))
            return id
        if t == 'room.close':
            if r.host != id:
                await err('HOST_ONLY')
                return id
            self.rooms.pop(r.id, None)
            r.match = None
            members = list(r.members)
            r.members.clear()
            for k in members:
                self.sessions.pop(k, None)
            for k in members:
                if k in self.sockets:
                    await self.send(self.sockets[k], dict(t = 'room.left', reason = 'HOST_CLOSED', roomId = r.id))
            return id
        if t == 'chat.send':
            member = r.members[id]
            raw = msg.get('text')
            now = time.monotonic()
            if not isinstance(raw, str):
                await err('CHAT_INVALID')
                return id
            body = ''.join(c if c.isprintable() else ' ' for c in raw).strip()
            if not body or len(body) > 240:
                await err('CHAT_INVALID')
                return id
            recent = member.setdefault('chat_times', deque())
            while recent and now-recent[0] >= 5:
                recent.popleft()
            if len(recent) >= 4:
                await err('CHAT_RATE')
                return id
            recent.append(now)
            r.chat_seq += 1
            entry = dict(id = r.chat_seq, nick = member['nick'], sender = id, text = body, time = int(time.time()*1000))
            r.chat.append(entry)
            for k in list(r.members):
                if k in self.sockets:
                    await self.send(self.sockets[k], dict(t = 'chat.message', roomId = r.id, message = entry))
        elif t == 'room.configure':
            if r.host != id or r.match:
                await err('HOST_ONLY')
                return id
            previous_mode = r.settings['mode']
            previous_duel = r.settings['duelSize']
            incoming = msg.get('settings')
            s = settings({**r.settings, **(incoming if isinstance(incoming, dict) else {})})
            changed = previous_mode != s['mode'] or previous_duel != s['duelSize']
            if changed:
                self.evict_disconnected_lobby(r, r.connected_count())
            elif len(r.members) > s['maxPlayers']:
                self.evict_disconnected_lobby(r, s['maxPlayers'])
            if len(r.members) > s['maxPlayers']:
                await err('ROOM_FULL')
                return id
            r.settings = s
            if changed:
                for m in r.members.values():
                    m['pair'] = None
            r.rebalance_members(force_teams = changed)
            await self.state(r)
        elif t == 'room.team':
            if r.match:
                await err('MATCH_RUNNING')
                return id
            if r.settings['duelSize']:
                await err('PAIR_FULL')
                return id
            r.members[id]['team'] = r.team(msg.get('team'), id)
            await self.state(r)
        elif t == 'match.enter':
            if r.match and msg.get('matchId') == r.match_id:
                actor = r.match.actors.get(id)
                if actor and msg.get('gen') == actor['gen']:
                    r.match.enter(actor)
        elif t == 'room.loadout':
            kit = msg.get('kit')
            vest = msg.get('vest', 0)
            if not valid_kit(kit, vest, r.settings['duelSize']):
                await err('INVALID_LOADOUT')
                return id
            if r.match:
                a = r.match.actors.get(id)
                if (not a or msg.get('matchId') != r.match_id or msg.get('gen') != a['gen']
                        or not r.match.change_loadout(a, kit, vest)):
                    await err('LOADOUT_LOCKED')
                    return id
                await self.send(ws, dict(t='loadout.accepted', matchId=r.match_id, kit=kit, vest=vest))
            r.members[id]['kit'] = list(kit)
            r.members[id]['vest'] = vest
            await self.state(r)
        elif t == 'room.start':
            if r.host != id or r.match:
                await err('HOST_ONLY')
                return id
            if not r.can_start():
                await err('NEED_PARTICIPANTS')
                return id
            await self.start(r)
        elif t == 'room.restart':
            if r.host != id:
                await err('HOST_ONLY')
                return id
            if not r.match or not r.match.ended:
                await err('MATCH_RUNNING')
                return id
            await self.start(r)
        elif t == 'room.stop':
            if r.host != id:
                await err('HOST_ONLY')
                return id
            r.match = None
            r.rebalance_members()
            await self.state(r)
        elif t == 'input':
            if not r.match or r.match.ended or msg.get('matchId') != r.match_id:
                return id
            a = r.match.actors.get(id)
            if not a or not a['connected']:
                return id
            seq = msg.get('seq')
            last = a['queue'][-1]['seq'] if a['queue'] else a['ack']
            if type(seq) is not int or not last < seq <= last+10000:
                return id
            if a['hp'] <= 0 or a.get('awaitingEntry'):
                a['ack'] = seq
                return id
            cmd = {k: msg.get(k) is True for k in ('forward', 'back', 'left', 'right', 'shift', 'sprint', 'crouch', 'jump', 'fire', 'press', 'reload', 'ads')}
            cmd.update(seq = seq, yaw = math.remainder(num(msg.get('yaw'), a['yaw']), math.tau), pitch = max(-1.48, min(1.48, num(msg.get('pitch'), a['pitch']))), auto = msg.get('auto') is not False, select = msg.get('select') if type(msg.get('select')) is int else None, cycle = msg.get('cycle') if type(msg.get('cycle')) is int else 0)
            a['queue'].append(cmd)
        else:
            await err('UNSUPPORTED_MESSAGE')
        return id
    async def start(self, r):
        was_running = r.match is not None
        r.match = None
        if r.settings['duelSize'] or len(r.members) + r.bot_count() > r.settings['maxPlayers']:
            self.evict_disconnected_lobby(r, r.connected_count())
        r.rebalance_members()
        members = list(r.members.values())
        if not any(m['connected'] for m in members):
            return
        if not r.can_start():
            if was_running:
                await self.state(r)
            return
        s = {**r.settings, 'bots': r.bot_count()}
        r.match = Match(s, members, prepare = 3)
        r.match.stage_players()
        r.match_id = secrets.token_hex(4)
        match = r.match
        for m in members:
            if not m['connected']:
                r.match.actors[m['id']].update(connected = False, hp = 0)
        for m in members:
            if m['id'] in self.sockets:
                await self.send(self.sockets[m['id']], dict(t = 'room.start', roomId = r.id, settings = s, matchId = r.match_id))
        if r.match is match and r.id in self.rooms:
            await self.state(r)
    async def loop(self):
        interval = 1/30
        next_tick = time.monotonic()
        while True:
            next_tick += interval
            now = time.monotonic()
            for r in list(self.rooms.values()):
                for id, m in list(r.members.items()):
                    if not m['connected'] and m.get('until', 0) < now:
                        await self.leave(id)
                if r.id not in self.rooms or not r.match:
                    continue
                if not any(m['connected'] for m in r.members.values()):
                    continue
                match = r.match
                match_id = r.match_id
                for id in r.members:
                    if id in match.actors and id in self.sockets:
                        match.actors[id]['ping'] = round(self.sockets[id].latency*1000)
                match.step()
                if match.ended and match.restart <= 0:
                    await self.start(r)
                    continue
                shared = match.snapshot_shared()
                for id in list(r.members):
                    if id in self.sockets and id in match.actors:
                        await self.send(self.sockets[id], {**match.snapshot(id, shared), 'matchId': match_id})
                match.events = []
            end = time.monotonic()
            stats = self.network_stats
            stats['ticks'] += 1
            stats['lateTicks'] += int(end > next_tick)
            stats['maxTickWorkMs'] = max(stats['maxTickWorkMs'], round((end-now)*1000, 3))
            await asyncio.sleep(max(0, next_tick-end))
            if time.monotonic()-next_tick > .15:
                next_tick = time.monotonic()
