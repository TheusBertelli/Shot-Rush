"""The first uphill airborne tick must clear the rising surface."""
import math
import unittest
from server.gameplay.movement import move, ramp_support, R


class RampLaunch(unittest.TestCase):
    def test_launch_and_touchdown(self):
        for sign in (1, -1):
            slope = dict(z0=-6, z1=6, w=4, x=0, h0=2-2*sign, h1=2+2*sign)
            arena = dict(blocks=[], ramps=[slope])
            z = -4 * sign
            p = dict(x=0, y=ramp_support(slope, 0, z), z=z, vx=0, vz=sign*R['sprint'], vy=0,
                     grounded=True, height=R['height'], yaw=math.pi if sign > 0 else 0, coyote=0)
            for tick in range(110):
                move(p, dict(forward=True, jump=tick == 0), arena, 1)
                self.assertGreater(sign * p['vz'], R['sprint'] * .6)
                self.assertGreaterEqual(p['y'] + 1e-6, ramp_support(slope, p['x'], p['z']))
                if tick == 0:
                    self.assertFalse(p['grounded'])
                    self.assertAlmostEqual(sign * p['vz'], R['sprint'])
            self.assertTrue(p['grounded'])
