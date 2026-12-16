import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {gameFrameURL, publicGameURL} from '../../../public/js/audio/session.js';
const read = path => fs.readFileSync(new URL('../../../'+path, import.meta.url), 'utf8');
const code = read('public/js/audio/player-shell.js').replace(/^import .*?;\s*$/gm,'');
function fixture() {
    const frames = [], raf = [], timers = new Map();
    let timer = 0;
    const loc = {href:'http://local:3000/?view=solo'};
    const root = () => ({hidden:false, classList:{toggle(){}}, textContent:''});
    const els = {'loading':root(),'loading-message':root(),'loading-retry':root()};
    const window = {};
    function makeFrame() {
        const attributes = new Map(), classes = new Set(['route-pending']);
        const menu = {hidden:false};
        const f = {inert:true, removed:false, deactivated:0, menu, events:{},
            contentWindow:{location:{href:'about:blank'}, Event:class {}, dispatchEvent(){f.deactivated++;}},
            contentDocument:{documentElement:{dataset:{}}, querySelector(s){return s==='.ev-shell'?menu:null;}},
            classList:{remove:k=>classes.delete(k),contains:k=>classes.has(k)},
            setAttribute:(k,v)=>attributes.set(k,v),removeAttribute:k=>attributes.delete(k),
            addEventListener:(k,fn)=>f.events[k]=fn,
            remove(){f.removed=true;},
            load(ready=true){f.contentWindow.location.href=f.src;f.contentDocument.documentElement.dataset.menuReady=String(ready);f.events.load();}
        };
        return f;
    }
    const document = {getElementById:id=>els[id],createElement:makeFrame,body:{append:f=>frames.push(f)}};
    class AudioManager {bindGestures(){} setVolume(){} setMusicVolume(){} setMix(){} unlock(){}}
    vm.runInNewContext(code,{window,document,location:loc,history:{replaceState(_a,_b,v){loc.href=v;}},AudioManager,loadSettings:()=>({}),bindFullscreen(){},gameFrameURL,publicGameURL,requestAnimationFrame:fn=>raf.push(fn),setTimeout:fn=>{timers.set(++timer,fn);return timer;},clearTimeout:id=>timers.delete(id)});
    function flush(){while(raf.length)raf.shift()();}
    function shown(){return frames.filter(f=>!f.removed&&!f.classList.contains('route-pending'));}
    function live(){return frames.filter(f=>!f.removed);}
    function initial(){frames[0].load();flush();return frames[0];}
    return {window,frames,els,loc,flush,shown,live,initial};
}
test('route swap preserves old frame until the new initialized document is ready, then releases it',()=>{
    const f=fixture(), old=f.initial();
    f.window.afterglowNavigate('/lan.html',old.contentWindow);
    const next=f.frames.at(-1);assert.deepEqual(f.shown(),[old]);assert.equal(next.inert,true);assert.equal(f.live().length,2);
    next.load();assert.deepEqual(f.shown(),[old]);f.flush();
    assert.deepEqual(f.shown(),[next]);assert.equal(f.live().length,1);assert.equal(old.deactivated,1);assert.equal(next.inert,false);assert.equal(f.loc.href,'http://local:3000/lan.html');
});
test('switching back to local navigation cancels stale frame loads and stale window events',()=>{
    const f=fixture(),old=f.initial();f.window.afterglowNavigate('/lan.html',old.contentWindow);const next=f.frames.at(-1);
    next.load();f.window.afterglowSyncRoute('/?view=training',old.contentWindow);f.flush();
    assert.deepEqual(f.shown(),[old]);assert.equal(next.removed,true);assert.equal(f.loc.href,'http://local:3000/?view=training');
    f.window.afterglowNavigate('/lan.html',next.contentWindow);assert.equal(f.live().length,1);
});
test('failed route keeps last menu visible and retries without a full document reload',()=>{
    const f=fixture(),old=f.initial();f.window.afterglowNavigate('/lan.html',old.contentWindow);f.frames.at(-1).load(false);
    assert.deepEqual(f.shown(),[old]);assert.equal(f.els['loading-retry'].hidden,false);f.els['loading-retry'].onclick();
    const next=f.frames.at(-1);next.load();f.flush();assert.deepEqual(f.shown(),[next]);assert.equal(f.els.loading.hidden,true);
});
test('pending navigation cannot replace a running match',()=>{
    const f=fixture(),old=f.initial();f.window.afterglowNavigate('/lan.html',old.contentWindow);old.menu.hidden=true;f.frames.at(-1).load();f.flush();assert.deepEqual(f.shown(),[old]);assert.equal(f.live().length,1);
});
test('both navigation bars have the same ordered entries and LAN training has the room leave guard',()=>{
    const nav=page=>read('public/'+page+'.html').match(/<nav aria-label="Menu principal"[\s\S]*?<\/nav>/)[0];
    const ids=page=>[...nav(page).matchAll(/<(?:a|button)\b[^>]*\bid="([^"]+)"/g)].map(m=>m[1]);
    assert.deepEqual(ids('index').slice(0,4),['nav-home','nav-solo','nav-training','nav-multiplayer']);
    assert.deepEqual(ids('lan').slice(0,4),ids('index').slice(0,4));
    assert.equal(ids('index').length,7);assert.equal(ids('lan').length,7);
    assert.match(nav('lan'),/<a[^>]*id="nav-training"[^>]*data-leave-nav=""[^>]*href="\/\?view=training"/);
    assert.match(read('public/js/network/lan.js'),/querySelectorAll\('\[data-leave-nav\]'\)/);
    assert.match(read('public/js/ui/menu.js'),/mode\(document\.documentElement\.dataset\.menuView === 'solo', new URLSearchParams\(location\.search\)\.get\('view'\) === 'training'\)/);
});
