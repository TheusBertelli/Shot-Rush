"""CPU-only benchmark of authoritative simulation and AI LOS; pass 1.4.4 root."""
import json, statistics, subprocess, sys
from pathlib import Path
SCRIPT=r'''
import json,random,time,sys
from server.match import Match,world,visible
from server.rooms import settings
try: from server.match import ai_visible as los
except ImportError: los=visible
seed=int(sys.argv[1]);random.seed(seed)
m=Match(settings(dict(mode='ffa',map='metro',bots=8,maxPlayers=9,difficulty='medium',seconds=300,limit=100)),[dict(id='p',nick='P')])
for _ in range(90):m.step();m.events.clear()
start=time.perf_counter()
for _ in range(600):m.step();m.events.clear()
ms=(time.perf_counter()-start)*1000
mp=world('metro');rng=random.Random(seed);rays=[([rng.uniform(-20,20),rng.uniform(0,4),rng.uniform(-20,20)],[rng.uniform(-20,20),rng.uniform(0,4),rng.uniform(-20,20)]) for _ in range(10000)]
start=time.perf_counter();hits=sum(los(mp,a,b) for a,b in rays);losms=(time.perf_counter()-start)*1000
print(json.dumps(dict(ms=ms,losMs=losms,visible=hits,shots=sum(a['shots'] for a in m.actors.values()),kills=sum(a['kills'] for a in m.actors.values()))))
'''
if __name__=='__main__':
    roots=[Path(sys.argv[1]).resolve(),Path(__file__).resolve().parents[2]];trials=[[],[]]
    for i in range(4):
        for j in (i%2,1-i%2):
            row=json.loads(subprocess.check_output([sys.executable,'-B','-c',SCRIPT,str(145+i)],cwd=roots[j],text=True));trials[j].append(row)
    print(json.dumps(dict(scenario='Metro FFA, 8 bots, 600 server ticks + 10000 LOS, 4 alternating trials',python=sys.version,trials=trials,medianMs=[statistics.median(r['ms'] for r in a) for a in trials],medianLosMs=[statistics.median(r['losMs'] for r in a) for a in trials]),indent=2))
