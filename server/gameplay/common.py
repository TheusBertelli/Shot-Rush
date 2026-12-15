"""Shared numerical helpers."""
import math

def clamp(x, a, b):
    return max(a, min(b, x))

def approach(x, y, n):
    return min(y, x+n) if x < y else max(y, x-n)

def num(x, default = 0):
    return x if type(x) in (int, float) and abs(x) < 1e10 and math.isfinite(x) else default

def dist(a, b):
    return math.hypot(a['x']-b['x'], a['z']-b['z'])
