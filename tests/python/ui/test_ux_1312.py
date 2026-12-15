import math, unittest
from server.match import Match
from server.rooms import settings
class MetalRampAudioTest(unittest.TestCase):
    def test_real_ramp_and_deck_preserve_step_cadence(self):
        m=Match(settings(dict(mode='ffa',bots=0,limit=100)),[dict(id='a',nick='A')]);a=m.actors['a']
        m.map={'width':40,'depth':40,'blocks':[{'x':0,'y':0,'z':8,'w':6,'d':4,'h':2,'material':'metal'}],'ramps':[{'x':0,'w':6,'z0':0,'z1':6,'h0':0,'h1':2,'material':'metal'}],'solids':[]}
        a.update(x=0,y=0,z=-1,vx=0,vy=0,vz=0,grounded=True)
        ticks=[];max_y=0
        for i in range(90):
            m.events=[];a['queue'].append(dict(seq=i+1,yaw=math.pi if i<45 else 0,pitch=0,forward=True));m.step();max_y=max(max_y,a['y'])
            for e in m.events:
                if e.get('actor')!='a':continue
                self.assertNotEqual(e['type'],'land')
                if e['type']=='step':ticks.append(i)
        self.assertGreater(max_y,1.9);self.assertLess(a['y'],1);self.assertGreater(len(ticks),3);self.assertTrue(all(b-a>=6 for a,b in zip(ticks,ticks[1:])))

    def test_actual_metal_pcm_levels(self):
        from pathlib import Path
        from statistics import median
        import wave, struct, math, json
        root=Path(__file__).resolve().parents[3];report=json.loads((root/'docs/audio-metal-1312.json').read_text(encoding='utf-8'))
        def measured(kind,mat,index):
            name=f'ag-{kind}-{mat}-{index}.wav'
            with wave.open(str(root/'public/audio'/name)) as w:
                self.assertEqual((w.getframerate(),w.getsampwidth(),w.getnchannels()),(48000,2,1));pcm=[v/32768 for (v,) in struct.iter_unpack('<h',w.readframes(w.getnframes()))]
            return math.sqrt(sum(x*x for x in pcm)/len(pcm)), max(abs(x) for x in pcm),abs(sum(pcm)/len(pcm))
        for kind,count in [('step',4),('land',2)]:
            target=min(median(measured(kind,mat,i)[0] for i in range(1,count+1)) for mat in ('stone','wood'))
            for i in range(1,count+1):
                rms,peak,dc=measured(kind,'metal',i);self.assertLessEqual(rms,target*10**(-1.7/20));self.assertLess(peak,.40 if kind=='step' else .66);self.assertLess(dc,.001)
                entry=report[f'ag-{kind}-metal-{i}.wav']['after'];self.assertAlmostEqual(20*math.log10(rms),entry['rmsDbfs'],places=7);self.assertLess(entry['band2to7kFraction'],.01)
