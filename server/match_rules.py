"""Match policy mirrored in public/js/entities/match-rules.js."""
OVERTIME_SECONDS = 60

def match_options(o):
    team = o.get('mode') == 'tdm'
    duel = team and o.get('duelSize') in (1, 2)
    return dict(respawnSeconds=1.5, spawnProtection=0 if duel else 15 if team else 8,
                overtime=not duel and o.get('overtime') in (True, 'true'))

def match_decision(scores, left, limit, overtime, extra):
    top = max(scores, default = 0)
    leaders = scores.count(top)
    if extra:
        if leaders == 1:
            return dict(end = True, reason = 'MORTE SÚBITA')
        return dict(end = True, reason = 'PRORROGAÇÃO ESGOTADA') if left <= 0 else dict(end = False)
    if top < limit and left > 0:
        return dict(end = False)
    if overtime and leaders > 1:
        return dict(end = False, extra = True)
    return dict(end = True, reason = 'META ATINGIDA' if top >= limit else 'TEMPO ESGOTADO')
