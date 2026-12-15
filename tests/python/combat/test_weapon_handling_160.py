"""Authoritative traces for the fictional weapon-handling rules."""
import json, unittest
from pathlib import Path
from server.match import Match, W, KNIFE, DT
from server.rooms import settings
FIXTURE=Path(__file__).resolve().parents[2]/'fixtures'/'combat'/'weapon-handling-trace.json'

def trace():
    result={}
    for i,w in enumerate(W):
        m=Match(settings(dict(mode='ffa',bots=0)),[dict(id='a',nick='A',kit=[0 if i==KNIFE else i])]);a=m.actors['a'];a.update(weapon=i,drawLeft=0,protect=0)
        frames=[]
        for n in range(90):
            fire=n<15 or 16<=n<31 or 45<=n<75
            cmd=dict(fire=fire,press=fire,ads=n>=45,reload=n==34)
            for k in range(4):m.combat(a,cmd if k==0 else dict(fire=fire,ads=n>=45),DT)
            s=a['slots'][i];frames.append([a['shots'],a['chain'],a['bloom'],a['held'],a['attackAge'],s['ammo'],s['reserve'],s['cooldown'],a['reloadLeft']])
        result[w['id']]=frames
    return result

class HandlingParity(unittest.TestCase):
    def test_authoritative_trace(self):
        expected=json.loads(FIXTURE.read_text(encoding='utf-8'));actual=trace()
        for w,frames in actual.items():
            for n,(a,b) in enumerate(zip(frames,expected[w])):
                for x,y in zip(a,b):self.assertAlmostEqual(x,y,places=8,msg=f'{w} frame {n}')
