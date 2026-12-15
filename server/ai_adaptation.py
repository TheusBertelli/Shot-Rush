"""Bounded match-local adaptation, based on confirmed observations only."""
import math
from .ai_foundation import AI
C = AI['adaptation']
def clamp(v, a, b):
    return max(a, min(b, v))
def new_adaptation():
    return dict(samples = 0, distance = (C['close']+C['far'])/2, pressure = 0, confidence = 0)
def observe_encounter(s, distance, threats):
    if not math.isfinite(distance) or distance < 0 or not math.isfinite(threats):
        return
    s['distance'] += (clamp(distance, C['close'], C['far'])-s['distance'])*C['alpha']
    s['pressure'] += (clamp((threats-1)/2, 0, 1)-s['pressure'])*C['alpha']
    s['samples'] = min(1000000, s['samples']+1)
    s['confidence'] = min(1, s['confidence']+1/C['minSamples'])
def adaptation_bias(s, profile):
    weight = s['confidence']*profile['adaptation'] if s['samples'] >= C['minSamples'] else 0
    closeness = 1-2*clamp((s['distance']-C['close'])/(C['far']-C['close']), 0, 1)
    return 1+weight*C['maxDistanceShift']*closeness, weight*C['maxCoverBias']*clamp((closeness+1)/2*.6+s['pressure']*.4, 0, 1)
