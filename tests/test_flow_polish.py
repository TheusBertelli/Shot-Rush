import unittest
from server.match import part_pose,PARTS,cast
class FlowPolish(unittest.TestCase):
    def test_rigid_crouch_regions(self):
        for i in range(61):
            h=1.72-i*.01
            y,hh=part_pose(PARTS[0],h);self.assertAlmostEqual(y,1.57-i*.01);self.assertEqual(hh,.34)
            y,hh=part_pose(PARTS[1],h);self.assertAlmostEqual(y,1.08-.56*i/60);self.assertEqual(hh,.64)
    def test_crouched_hitboxes(self):
        m={'solids':[]};a={'x':0,'y':0,'z':0,'yaw':0,'hp':100,'height':1.12}
        for h in [.84,1.10]:self.assertEqual(cast(m,[a],[0,h,3],[0,0,-1],6)['part']['zone'],'head')
        self.assertEqual(cast(m,[a],[0,.55,3],[0,0,-1],6)['part']['zone'],'torso')
        self.assertIsNone(cast(m,[a],[0,1.3,3],[0,0,-1],6)['target'])
