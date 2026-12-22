"""Shared LAN snapshot serialization, preserving the protocol v1 fields."""
import math
from ..ffa_performance import ffa_stats

# Field order is part of the stable serialization; no per-snapshot split or merge.
PLAYER_FIELDS = tuple('id nick team color bot x y z vx vy vz yaw pitch height grounded coyote crouchFatigue crouchHeld airTuck jumpStamina landLeft landStrength tagLeft tagStrength moveMode moveMax hp armor armorMax vest quiet protect respawn kills deaths assists damageDone streak bestStreak shots hits weapon kit drawLeft reloadLeft reloadTotal recoil attackAge attackVariant bloom buffer held chain gen connected ping'.split())

def build_shared_snapshot(self):
    players = []
    for actor in self.actors.values():
        player = {key: actor[key] for key in PLAYER_FIELDS}
        if 'awaitingEntry' in actor:
            player.update(awaitingEntry=actor['awaitingEntry'], shop=self.loadout_status(actor))
        if self.duel and self.duel.phase == 'equip':
            player['barrierZ'] = math.copysign(self.map['barrier'], actor['spawnHistory'][0]['z'])
        if actor.get('inSpawn') and actor['protect'] <= 0 and actor['hp'] > 0:
            player['baseWarning'] = True
        if actor['hp'] <= 0:
            player.update(fallX=actor.get('fallX', 0), fallZ=actor.get('fallZ', 0))
        if actor.get('ffa') is not None:
            player['ffa'] = ffa_stats(actor)
        players.append(player)
    extra = {'duel': self.duel.state()} if self.duel else {}
    return dict(**extra, t = 'snapshot', tick = self.tick, left = self.left, overtime = self.extra, prepare = self.prepare, prepareSecond = max(0, math.ceil(self.prepare-1e-8)), players = players, scores = self.scores, ended = self.ended, winner = self.winner, reason = getattr(self, 'reason', ''), restart = self.restart, events = self.events, rockets = [dict(id = q['id'], pos = q['pos'], direction = q['d']) for q in self.rockets])
