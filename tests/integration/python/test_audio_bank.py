import json, os, unittest, struct, math
from tools.audio.wav_info import wav_info
from pathlib import Path
from urllib.request import urlopen
from server.match import Match, W, cast, boxplanes
from server.rooms import settings
class AudioBankTest(unittest.TestCase):
    def test_all_wavs_and_http_mime_cache(self):
        root=Path(__file__).resolve().parents[3]/'public/audio';names=json.loads((root/'manifest.json').read_text(encoding='utf-8'))
        report=json.loads((root.parents[1]/'docs/audio-mastering-0518.json').read_text(encoding='utf-8'))
        self.assertEqual(set(report),set(names))
        self.assertGreaterEqual(len(names),178)
        required=["count-three","count-two","count-one","count-go","result-win","result-loss","result-tie","confirm-kill-head"]+["ui-"+k for k in ("hover","click","tab","open","select","cancel","equip","remove","deny","chat","test")]
        self.assertTrue(all("ag-"+k+".wav" in names for k in required))
        for name in names:
            code,ch,sr,bits,n,pcm=wav_info((root/name).read_bytes())
            self.assertEqual((code,ch,sr,bits),(1,2 if name.startswith(('ag-menu','ag-ui-','ag-confirm-','ag-count-','ag-result-')) else 1,48000,16));self.assertEqual(len(pcm),n*ch*2)
            cap=10**((-6 if name in ('ag-menu.wav','ag-rocket-loop.wav') else -3)/20)
            peak=max(abs(v)/32768 for (v,) in struct.iter_unpack('<h',pcm))
            self.assertLessEqual(peak,cap)
            self.assertAlmostEqual(peak,report[name]['peak'],places=10)
            self.assertEqual(report[name]['clippedSamples'],0)
            if name=='ag-menu.wav':self.assertEqual(n,32*48000)
        base='http://127.0.0.1:'+os.getenv('PORT','3000')+'/audio/'
        with urlopen(base+'manifest.json') as r:self.assertEqual(json.load(r),names);self.assertEqual(r.headers['Cache-Control'],'no-cache')
        for name in names:
            with urlopen(base+name) as r:self.assertEqual(r.headers['Content-Type'],'audio/wav');self.assertIn('max-age=',r.headers['Cache-Control']);self.assertEqual(r.read(),(root/name).read_bytes())
    def test_natural_duration_footsteps(self):
        root=Path(__file__).resolve().parents[3]/'public/audio';steps=list(root.glob('ag-step-*.wav'))
        self.assertEqual(len(steps),20)
        for path in steps:
            code,ch,sr,bits,n,pcm=wav_info(path.read_bytes());self.assertTrue(.18<=n/sr<=.28,path.name)
            self.assertEqual(ch,1)
            self.assertLess(max(abs(v)/32768 for (v,) in struct.iter_unpack('<h',pcm)),.40)
    def test_loop_boundaries_and_varied_durations(self):
        root=Path(__file__).resolve().parents[3]/'public/audio'
        for name in ('ag-menu.wav','ag-rocket-loop.wav'):
            _,ch,_,_,_,pcm=wav_info((root/name).read_bytes())
            first=struct.unpack_from('<'+'h'*ch,pcm);last=struct.unpack_from('<'+'h'*ch,pcm,len(pcm)-ch*2)
            self.assertLess(max(abs(a-b)/32768 for a,b in zip(first,last)),.04)
        durations=[wav_info(p.read_bytes())[4] for p in root.glob('ag-*.wav')]
        self.assertGreater(len(set(durations)),140)
        self.assertGreater((root/'ag-shot-sniper-1.wav').stat().st_size,(root/'ag-shot-smg-1.wav').stat().st_size*2)
    def test_damage_and_death_events_are_authoritative_and_split(self):
        m=Match(settings(dict(mode='ffa',bots=0)),[dict(id='a',nick='A'),dict(id='b',nick='B')]);a,b=m.actors.values();b.update(protect=0,hp=100,armor=25)
        m.hurt(a,b,30,W[1]);h=next(e for e in m.events if e['type']=='hurt');self.assertEqual((h['shield'],h['health'],h['armorBreak'],h['killed']),(25,5,True,False))
        m.hurt(a,b,100,W[2]);h=[e for e in m.events if e['type']=='hurt'][-1];self.assertEqual((h['health'],h['killed']),(95,True));self.assertEqual(len([e for e in m.events if e['type']=='kill']),1)
    def test_reload_stage_empty_and_hit_material(self):
        m=Match(settings(dict(mode='ffa',bots=0)),[dict(id='a',nick='A'),dict(id='b',nick='B')]);a=m.actors['a'];a.update(drawLeft=0,auto=False);a['slots'][a['weapon']]['ammo']=0;m.combat(a,{'press':True});self.assertIn('empty',[e['type'] for e in m.events]);m.combat(a,{'reload':True});
        for _ in range(600):m.combat(a,{})
        self.assertEqual([e['stage'] for e in m.events if e['type']=='reload-stage'],[1,2,3]);self.assertIn('loaded',[e['type'] for e in m.events]);self.assertEqual(cast({'solids':[boxplanes(0,1,-2,4,2,.2)],'blocks':[{'material':'wood'}]},[],[0,1,0],[0,0,-1],4)['material'],'wood')

    def test_countdown_and_headshot_metadata(self):
        from unittest.mock import patch
        m=Match(settings(dict(mode='ffa',bots=0)),[dict(id='a',nick='A',kit=[2]),dict(id='b',nick='B')],prepare=3)
        values=[m.snapshot('a')['prepareSecond']]
        for _ in range(90):
            m.step();values.append(m.snapshot('a')['prepareSecond'])
        self.assertEqual(list(dict.fromkeys(values)),[3,2,1,0])
        a,b=m.actors.values();a.update(drawLeft=0,protect=0);b.update(hp=10,armor=0,protect=0)
        h=dict(target=b,part=dict(zone='head',mult=2),point=[b['x'],b['y']+1.5,b['z']],distance=2,world=False)
        with patch('server.match.cast',return_value=h):m.combat(a,{'fire':True,'press':True})
        shot=next(e for e in m.events if e['type']=='shot')
        self.assertEqual((shot['confirmedKind'],shot['headKill'],shot['multi'],shot['streak']),('kill',True,1,1))
