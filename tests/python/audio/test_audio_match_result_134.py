import json, struct, unittest, wave
from pathlib import Path
from unittest.mock import patch
from server.match import Match,W
from server.rooms import settings

class AudioMatchResult134(unittest.TestCase):
    def test_authoritative_streak_and_death_reset(self):
        m=Match(settings(dict(mode='ffa',bots=0)),[dict(id='a',nick='A'),dict(id='b',nick='B')]);a,b=m.actors.values()
        for i in range(1,8):
            a.update(hp=100,armor=0,protect=0,drawLeft=0,reloadLeft=0,held=0,chain=0,buffer=0)
            a['slots'][a['weapon']].update(cooldown=0,ammo=10)
            b.update(hp=1,armor=0,protect=0)
            h=dict(target=b,part=dict(zone='head',mult=2),point=[b['x'],b['y']+1.5,b['z']],distance=2,world=False)
            with patch('server.match.cast',return_value=h):m.combat(a,{'fire':True,'press':True})
            shot=[e for e in m.events if e['type']=='shot'][-1]
            self.assertEqual((shot['confirmedKind'],shot['headKill'],shot['streak']),('kill',True,i))
        b.update(hp=100,armor=0,protect=0);a.update(hp=1,armor=0,protect=0);m.hurt(b,a,100,W[1]);self.assertEqual(a['streak'],0)
    def test_pcm_mastering_metadata_and_legacy(self):
        root=Path(__file__).resolve().parents[3]/'public/audio';names=json.loads((root/'manifest.json').read_text(encoding='utf-8'));self.assertGreaterEqual(len(names),183)
        expected=[n for n in names if n.startswith('ag-step-')]+[f'ag-confirm-{k}.wav' for k in ['body','head','kill-1','kill-2','kill-3','kill-4','kill-5']]+[f'ag-result-{k}.wav' for k in ['win','loss','tie']]
        self.assertEqual(len(expected),30)
        for name in expected:
            with wave.open(str(root/name)) as w:
                self.assertEqual((w.getnchannels(),w.getsampwidth(),w.getframerate()),(1 if name.startswith('ag-step-') else 2,2,48000));x=[v[0] for v in struct.iter_unpack('<h',w.readframes(w.getnframes()))];self.assertGreater(max(map(abs,x)),3000);self.assertLess(max(map(abs,x)),23200);self.assertLess(abs(sum(x)/len(x)),164);self.assertLessEqual(abs(x[0]),1);self.assertLessEqual(abs(x[-1]),1)
        for name in ('ag-confirm-kill.wav','ag-confirm-kill-head.wav'):self.assertIn(name,names)
