"""Match policy mirrored in public/js/entities/match-rules.js."""
OVERTIME_SECONDS = 60

def match_options(o):
    value = o.get('respawnSeconds', 2)
    if isinstance(value, str):
        value = int(value) if value in ('1', '2', '3', '5') else 2
    protection = o.get('spawnProtection')
    return dict(respawnSeconds = value if type(value) in (int, float) and value in (1, 2, 3, 5) else 2, spawnProtection = 0 if protection is False or protection == 'false' else 1.5 if protection is True or protection == 'true' else 2, overtime = o.get('overtime') is True or o.get('overtime') == 'true')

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
