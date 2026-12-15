"""Match-local FFA presentation and statistics; mirrors ffa-performance.js."""
STREAKS = (3, 5, 7, 10, 15)

def new_ffa():
    return dict(points = 0, streak = 0, bestStreak = 0, lastKiller = None, duels = {}, leader = False, wasBottom = False)

def ffa_stats(a):
    f = a.get('ffa')
    return {k: f[k] for k in ('points', 'streak', 'bestStreak')} if f is not None else None

def ffa_death(killer, victim, contributors, actors, tick):
    v = victim.get('ffa')
    if v is None:
        return []
    ended = v['streak']
    v['streak'] = 0
    v['lastKiller'] = None if killer is victim else killer['id']
    k = killer.get('ffa')
    if k is None or killer is victim:
        return []
    notices = []
    k['points'] += 100
    if k['lastKiller'] == victim['id']:
        notices.append('revenge')
        k['lastKiller'] = None
    count = k['duels'].get(victim['id'], 0)+1
    k['duels'][victim['id']] = count
    v['duels'].pop(killer['id'], None)
    if count == 3:
        notices.append('domination')
    if ended >= 3:
        notices.append('interruption')
    if ended >= 5:
        k['points'] += 25
    if killer['hp'] > 0:
        k['streak'] += 1
        k['bestStreak'] = max(k['bestStreak'], k['streak'])
        if k['streak'] in STREAKS:
            notices.append(f"streak-{k['streak']}")
    for id, (damage, at) in contributors.items():
        helper = actors.get(id)
        if helper is not None and helper is not killer and helper is not victim and helper.get('ffa') is not None and damage >= 20 and tick-at <= 240:
            helper['assists'] += 1
            helper['ffa']['points'] += 50
    return notices

def ffa_standing(actors, killer):
    notices = []
    actors = list(actors)
    for a in actors:
        f = a.get('ffa')
        if f is None:
            continue
        rank = 1+sum(p['kills'] > a['kills'] for p in actors)
        lead = rank == 1 and a['kills'] > 0 and sum(p['kills'] == a['kills'] for p in actors) == 1
        bottom = rank > (len(actors)+1)//2
        if a is killer:
            if lead and not f['leader']:
                notices.append('leader')
            if f['wasBottom'] and not bottom:
                notices.append('comeback')
        f['leader'] = lead
        f['wasBottom'] = bottom
    return notices
