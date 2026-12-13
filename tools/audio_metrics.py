"""Summarize measured PCM master data; no production dependencies required."""
from pathlib import Path
import json
from statistics import median

def summarize(stats):
    groups={}
    for group in sorted({v['group'] for v in stats.values()}):
        values=[v for v in stats.values() if v['group']==group]
        groups[group]={'files':len(values),'peakMaxDbfs':max(v['peakDbfs'] for v in values),
                       'medianRmsDbfs':median(v['rmsDbfs'] for v in values),
                       'minRmsDbfs':min(v['rmsDbfs'] for v in values),
                       'maxRmsDbfs':max(v['rmsDbfs'] for v in values)}
    return {'files':len(stats),'peakMaxDbfs':max(v['peakDbfs'] for v in stats.values()),
            'clippedSamples':sum(v['clippedSamples'] for v in stats.values()),
            'groups':groups}

if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]/'docs'
    stats=json.loads((root/'audio-mastering-0518.json').read_text(encoding='utf-8'))
    (root/'audio-summary-0518.json').write_text(json.dumps(summarize(stats),indent=2)+'\n', encoding='utf-8')
