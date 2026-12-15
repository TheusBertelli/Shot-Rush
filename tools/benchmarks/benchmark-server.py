"""Run from project root: python -m tools.benchmarks.benchmark-server (no sockets/GPU)."""
import json, random, statistics, time, sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]))
from server.match import Match
from server.rooms import settings

for name in ('foundry','industrial-zone','outpost'):
    samples=[[],[]]
    for trial in range(6):
        for index in (trial%2,1-trial%2):
            random.seed(1234)
            match=Match(settings(dict(mode='ffa',map=name,bots=8,maxPlayers=9,difficulty='medium',seconds=300,limit=100)),[dict(id='p',nick='P')])
            if not index:match.map={k:v for k,v in match.map.items() if k!='_spatial'}
            times=[]
            for tick in range(150):
                t=time.perf_counter();match.step();elapsed=(time.perf_counter()-t)*1000;match.events=[]
                if tick>=30:times.append(elapsed)
            if trial:samples[index].append(statistics.median(times))
    print(json.dumps(dict(map=name,tickMedianMs=[statistics.median(s) for s in samples])),flush=True)
