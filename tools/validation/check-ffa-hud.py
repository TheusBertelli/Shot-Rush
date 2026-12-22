"""DOM-only test of actual scoreboard renderers and FFA feedback, no WebGL."""
from pathlib import Path
import os,re,json,subprocess,sys
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]/'public'
def read(path):return (ROOT/path).read_text(encoding='utf-8')
def without_imports(code):return re.sub(r'^import .*?;\s*','',code,flags=re.M)
def html(name):
    s=re.sub(r'<script\b[^>]*>[\s\S]*?</script>','',read(name+'.html'))
    return re.sub(r'<link[^>]*href="(/css/[^"?]+)(?:\?[^" ]+)?"[^>]*>',lambda m:'<style>'+read(m[1][1:])+'</style>',s)
# Real scoring outputs, with rendering isolated from WebGL.
PROJECT=ROOT.parent
sys.path.insert(0,str(PROJECT))
solo_fixture=subprocess.check_output(['node','--input-type=module','-e',r"""
import fs from 'node:fs';
import {SoloMatch,standings} from './public/js/entities/solo.js';
import {BotSquad} from './public/js/entities/bot-ai.js';
import {Arsenal} from './public/js/weapons/arsenal.js';
import {ffaStanding} from './public/js/entities/ffa-performance.js';
const map=JSON.parse(fs.readFileSync('public/data/maps/foundry-ffa.json','utf8'));
const solo=new SoloMatch({mode:'ffa',spawnProtection:false});
const squad=new BotSquad(map,2,'medium',()=>{},()=>.5,'ffa',{spawnProtection:false});
squad.reset(solo.proxy);const [b,c]=squad.items;
const arsenal=new Arsenal(map,squad.items);arsenal.owner=solo.proxy;
const rows=()=>standings(arsenal.kills,solo.deaths,squad.items,true,solo.proxy);
let events=[];arsenal.onDamage=e=>{if(e.killed)events=[...e.ffaEvents,...ffaStanding([solo.proxy,...squad.items],solo.proxy)]};
const initial=rows();for(let i=0;i<3;i++){b.protect=0;arsenal.hurt(b,1000);if(i<2)squad.spawn(b,solo.proxy,[c]);}
const afterKills=rows();squad.spawn(b,solo.proxy,[c]);b.protect=0;arsenal.hurt(b,25);c.arsenal.hurt(b,1000);
console.log(JSON.stringify({initial,afterKills,afterAssist:rows(),events}));
"""],cwd=PROJECT,text=True)
solo_fixture=json.loads(solo_fixture)
lan_fixture=json.loads(subprocess.check_output(['python','-B','-c',r"""
import json
from server.match import Match,W
from server.rooms import settings
m=Match(settings(dict(mode='ffa',bots=0,spawnProtection=False,seconds=60,limit=50)),[dict(id=i,nick=i) for i in 'abc'])
a,b,c=m.actors.values()
def rows():
    players=m.snapshot_shared()['players'];return [dict(p,rank=1+sum(q['kills']>p['kills'] for q in players)) for p in sorted(players,key=lambda p:-p['kills'])]
initial=rows()
for i in range(3):
    b['protect']=0
    m.hurt(a,b,1000,W[2]);events=m.events[-1]['ffaEvents'];m.spawn(b)
afterKills=rows();b["protect"]=0;m.hurt(a,b,25,W[2]);m.hurt(c,b,1000,W[2]);print(json.dumps(dict(initial=initial,afterKills=afterKills,afterAssist=rows(),events=events)))
"""],cwd=PROJECT,text=True))
for fixture in [solo_fixture,lan_fixture]:
    assert fixture['afterKills'][0]['ffa']==dict(points=300,streak=3,bestStreak=3)
    assert fixture['afterAssist'][0]['ffa']['points']==350 and fixture['afterAssist'][0]['assists']==1
    assert 'domination' in fixture['events'] and 'streak-3' in fixture['events']
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    for name,fn,source in [('index','renderRows','js/ui/hud/solo-scoreboard.js'),('lan','tableRows','js/ui/hud/lan-scoreboard.js')]:
        # Functions can be compact or formatted; capture the complete top-level declaration.
        code_source=read(source)
        match=re.search(r'^(?:export )?function '+re.escape(fn)+r'\([^\n]*?\)\s*\{(?:[^\n]*\}[^\S\n]*$|[\s\S]*?^\})',code_source,re.M)
        assert match, f'Missing renderer: {fn}'
        shared=without_imports(read('js/ui/hud/scoreboard-common.js')).replace('export function ', 'function ')
        line=shared+'\n'+match.group(0).removeprefix('export ')
        for width,height in [(390,844),(1366,768),(1920,1080)]:
            page=browser.new_page(viewport={'width':width,'height':height},reduced_motion='reduce');page.set_content(html(name))
            page.evaluate('''()=>{for(const id of ['menu','lan-menu']){const el=document.getElementById(id);if(el)el.hidden=true;}document.getElementById('hud').hidden=false;document.getElementById('scoreboard').hidden=false;}''')
            fixture=solo_fixture if name=='index' else lan_fixture
            page.evaluate("()=>{document.getElementById('match-header').hidden=false;document.getElementById('scoreboard').hidden=true;}")
            module=without_imports(read('js/ui/score-hud.js'))
            page.evaluate("""async code=>{window.score=await import('data:text/javascript;charset=utf-8,'+encodeURIComponent(code))}""",module)
            for key in ('initial','afterKills','afterAssist'):
                page.evaluate("""({rows,name})=>score.topScore({rows,isSelf:p=>name==='index'?p.player:p.id==='a',color:()=> '#db9358',clock:'9:00',limit:50,tdm:false,scores:{blue:0,red:0}})""",dict(rows=fixture[key],name=name))
                assert page.locator('#participant-strip .pilot').count()==len(fixture[key])
                assert page.locator('#participant-strip .pilot.self').count()==1
                scores = page.locator('#participant-strip .pilot-kills')
                assert scores.all_text_contents() == [str(row['kills']) for row in fixture[key]]
                assert scores.first.is_visible()
                assert page.locator('#match-strip time').inner_text()=='9:00'
                assert 'PTS' not in page.locator('#match-header').inner_text()
                rect=page.locator('#match-header').bounding_box()
                assert rect and rect['x']>=0 and rect['x']+rect['width']<=width, (name,width,rect)
            page.evaluate("""()=>score.topScore({rows:[{id:'a',nick:'A',team:'blue',player:true,rank:1,kills:1,deaths:0}],isSelf:p=>p.id==='a',color:()=> '#db9358',clock:'9:00',limit:75,tdm:true,scores:{blue:1,red:0}})""")
            assert page.locator('#match-strip .team-total').all_text_contents()==['1','0']
            page.evaluate("()=>document.getElementById('scoreboard').hidden=false")
            code="const $=id=>document.getElementById(id),myId='a',ping=0,actorColor=()=> '#db9358',color=actorColor,text=(tag,value)=>{const e=document.createElement(tag);e.textContent=value;return e;};\n"+line+'\nwindow.renderTest='+('renderRows' if name=='index' else '(id,rows)=>tableRows(id,rows,myId,ping,color)')+';'
            page.add_script_tag(content=code)
            page.evaluate('''()=>renderTest('score-rows',Array.from({length:8},(_,i)=>({id:i?'b'+i:'a',nick:'Jogador '+i,player:!i,rank:i+1,kills:8-i,deaths:i,assists:2,ffa:{points:800,streak:1,bestStreak:5}})))''')
            assert page.locator('#score-rows tr').count()==8
            assert page.locator('#scoreboard th[data-ffa]:visible').count()==2
            assert page.locator('#score-rows tr').first.locator('td').count()==(7 if name=='index' else 9)
            assert page.locator('#score-rows tr').first.inner_text().find('800')<0
            page.evaluate("()=>renderTest('score-rows',[{id:'a',nick:'A',team:'blue',player:true,rank:1,kills:2,deaths:1}])")
            assert page.locator('#scoreboard th[data-ffa]:visible').count()==0
            assert page.locator('#score-rows tr').first.locator('td').count()==(5 if name=='index' else 7)
            page.evaluate("()=>document.getElementById('scoreboard').hidden=true")
            module=read('js/audio/cues.js')+'\n'+read('js/entities/ffa-performance.js')+'\n'+without_imports(read('js/ui/hit-feedback.js'))
            page.evaluate("""async code=>{window.ffatest=await import('data:text/javascript;charset=utf-8,'+encodeURIComponent(code));window.cues=[];window.a={confirm:(k,h,m,n)=>cues.push(n),award:k=>cues.push(k)};}""",module)
            page.clock.install()
            page.evaluate("events=>{ffatest.presentAwards(events,a,'BOT');ffatest.presentConfirmation({type:'shot',damage:100,confirmedKind:'kill',multi:1,streak:3,eliminated:['BOT']},a);}",fixture['events'])
            banner = page.locator('#kill-confirm')
            award = page.locator('#award-confirm')
            assist = page.locator('#assist-confirm')
            assert banner.is_visible() and banner.locator('.kc-label').inner_text() == 'TRIPLO ABATE'
            assert page.locator('.kc-pips,#combat-medal').count() == 0
            assert award.get_attribute('data-award') == 'streak-3'
            assert 'EM ASCENSÃO' in award.inner_text() and 'DOMINANDO RIVAL' in award.inner_text()
            assert banner.get_attribute('data-stage') == '3'
            page.clock.run_for(1451)
            assert banner.is_visible() and banner.locator('.kc-label').inner_text() == 'TRIPLO ABATE'
            page.evaluate('ffatest.presentAssist(1,a)')
            assert 'ASSISTÊNCIA' in assist.inner_text() and '+50 PTS' in assist.inner_text()
            assert page.evaluate('cues') == [3]
            primary = banner.bounding_box()
            for row in (banner, award, assist):
                rect = row.bounding_box()
                assert rect and rect['x'] >= 0 and rect['x'] + rect['width'] <= width
                assert rect['y'] + rect['height'] <= height
                if row != banner:
                    assert rect['y'] >= primary['y'] + primary['height'] - 1
            page.clock.run_for(351)
            assert not banner.is_visible() and not award.is_visible() and assist.is_visible()
            page.clock.run_for(2000)
            assert not assist.is_visible() and page.evaluate('cues') == [3]
            page.evaluate('ffatest.clearHitFeedback()')
            page.clock.run_for(10000)
            assert not any(row.is_visible() for row in (banner, award, assist))
            page.evaluate("""()=>score.topScore({rows:[{id:'a',player:true,rank:1,kills:1,deaths:0}],isSelf:p=>p.id==='a',color:()=> '#db9358',clock:'PRORR. 0:59',limit:50,tdm:false,scores:{blue:0,red:0}})""")
            assert page.locator('#match-strip time.overtime').get_attribute('aria-label')=='Prorrogação 0:59'
            print(f'{name} {width}x{height} OK');page.close()
    browser.close()
