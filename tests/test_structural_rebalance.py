import unittest,math
from server.match import W,R,DT,move,mobility,world,splash,blocked,cast
class StructuralRebalance(unittest.TestCase):
    def test_exact_values_and_mobility(self):
        self.assertEqual((W[0]['mag'],W[0]['reserve'],W[0]['damage'],W[1]['damage'],W[3]['speed'],W[4]['blast'],W[5]['speed']),(30,120,24,30,.8,6.588,1.01))
        p=dict(x=0,y=0,z=0,vx=0,vy=0,vz=0,yaw=0,pitch=0,height=R['height'],grounded=True,coyote=0)
        for _ in range(120):move(p,{'forward':True},{'blocks':[],'ramps':[]},mobility(W[5],False,0))
        self.assertAlmostEqual(-p['vz'],R['walk']*1.01)
        self.assertEqual(mobility(W[3],True,0),.76)
    def test_new_blast_radius(self):
        w=W[4];m={'solids':[]};h=dict(point=[0,0,0],normal=[0,1,0],target=None)
        p=dict(x=6,y=0,z=0,yaw=0,height=1.72)
        self.assertEqual(splash(m,h,p,{**w,'blast':5.4}),0)
        self.assertGreater(splash(m,h,p,w),0);p['x']=7.5;self.assertEqual(splash(m,h,p,w),0)
    def test_bases_covered_and_center_open(self):
        for name in ('foundry','oasis','metro','outpost','courtyard','industrial-zone','maze','compound','resoforge'):
            m=world(name)
            for s in m['tdmSpawns']:
                self.assertFalse(blocked(m,s['x'],s['z'],s['y'],R['height']))
                self.assertTrue(cast(m,[],[s['x'],1.72,s['z']],[0,1,0],5)['world'])
            if name in ('foundry','metro'):self.assertTrue(cast(m,[],[0,1.8,4],[0,1,0],20)['world'])
