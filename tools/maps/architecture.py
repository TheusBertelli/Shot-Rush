"""Validate arena construction; does not mutate generated geometry."""
import json
from pathlib import Path
EPS=1e-6

def bounds(b):
    return ((b['x']-b['w']/2,b['x']+b['w']/2),(b['y'],b['y']+b['h']),(b['z']-b['d']/2,b['z']+b['d']/2))
def overlaps(a,b):
    return tuple(min(x[1],y[1])-max(x[0],y[0]) for x,y in zip(a,b))
def face(a,b):
    d=overlaps(a,b);return sum(abs(x)<EPS for x in d)==1 and sum(x>EPS for x in d)==2

def architecture(m):
    bs=m['blocks'];bb=list(map(bounds,bs));assert len(set(b['id'] for b in bs+m['ramps']))==len(bs)+len(m['ramps'])
    for i,a in enumerate(bb):
        for j in range(i):assert not all(x>EPS for x in overlaps(a,bb[j])),(m['id'],bs[i]['id'],bs[j]['id'],'overlap')
    ground={i for i,b in enumerate(bs) if abs(b['y'])<EPS};q=list(ground)
    for i in q:
        for j in range(len(bb)):
            if j not in ground and face(bb[i],bb[j]):ground.add(j);q.append(j)
    for i,b in enumerate(bs):
        assert i in ground,(m['id'],b['id'],'floating')
        if b.get('roofShade'):
            supports=[j for j,a in enumerate(bb) if j!=i and abs(a[1][1]-bb[i][1][0])<EPS and overlaps(a,bb[i])[0]>EPS and overlaps(a,bb[i])[2]>EPS]
            assert len(supports)>=2,(m['id'],b['id'],'unsupported roof')
        if b['material'].startswith('lamp'):
            assert any(j!=i and abs(a[1][0]-bb[i][1][1])<EPS and overlaps(a,bb[i])[0]>EPS and overlaps(a,bb[i])[2]>EPS for j,a in enumerate(bb)),(m['id'],b['id'],'floating lamp')
    for r in m['ramps']:
        for b,a in zip(bs,bb):
            l,h=max(r['x']-r['w']/2,a[0][0]),min(r['x']+r['w']/2,a[0][1]);z0,z1=max(r['z0'],a[2][0]),min(r['z1'],a[2][1]);top=lambda z:r['h0']+(r['h1']-r['h0'])*(z-r['z0'])/(r['z1']-r['z0'])
            assert h-l<EPS or z1-z0<EPS or max(top(z0),top(z1))<=b['y']+EPS,(m['id'],r['id'],b['id'],'ramp overlaps solid')
    return m

if __name__=='__main__':
    root=Path(__file__).resolve().parents[2]/'public/data/maps'
    for p in sorted(root.glob('*.json')):
        m=json.loads(p.read_text(encoding='utf-8'))
        if 'tdmSpawns' in m:architecture(m);print(p.stem,'OK')
