"""Stage 5.5 isolated DOM and snapshot benchmark (not a WebGL/FPS benchmark).
Usage: python tools/benchmarks/benchmark-hud-snapshot-55.py --baseline PATH
The baseline must be the stage 5.4 project root. Chromium/Playwright are optional
for the DOM section; no additional runtime game dependencies are needed.
"""
import argparse
import importlib.util
import json
import os
from pathlib import Path
import platform
import random
import re
import statistics
import sys
import time

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from server.match import Match
from server.rooms import settings
from server.gameplay.snapshot import build_shared_snapshot


def measure_snapshots(baseline):
    spec = importlib.util.spec_from_file_location('server.gameplay.stage54_baseline', baseline / 'server/gameplay/snapshot.py')
    old = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(old)
    result = []
    for mode, count in [('ffa', 9), ('tdm', 6)]:
        random.seed(55)
        m = Match(settings(dict(mode=mode, bots=count-1, maxPlayers=count, spawnProtection=False)), [dict(id='p', nick='P')])
        assert len(m.actors) == count
        funcs = [old.build_shared_snapshot, build_shared_snapshot]
        assert json.dumps(funcs[0](m)) == json.dumps(funcs[1](m))
        samples = [[], []]
        for trial in range(9):
            for index in (trial % 2, 1 - trial % 2):
                fn = funcs[index]
                t = time.perf_counter_ns()
                for _ in range(1000):
                    fn(m)
                elapsed = (time.perf_counter_ns() - t) / 1000 / 1000
                if trial:
                    samples[index].append(elapsed)
        result.append(dict(mode=mode, actors=count, calls_per_sample=1000, samples_us=samples,
                           median_us=[statistics.median(s) for s in samples]))
    return result


def measure_dom(baseline):
    from playwright.sync_api import sync_playwright
    rel = 'public/js/ui/hud/weapon-status-common.js'
    before = (baseline / rel).read_text(encoding='utf-8')
    after = (ROOT / rel).read_text(encoding='utf-8')
    helper = (ROOT / 'public/js/ui/dom-elements.js').read_text(encoding='utf-8')
    after = re.sub(r'^import .*?;\s*', '', after, flags=re.M) + '\n' + helper
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), headless=True,
                                    args=['--no-sandbox', '--disable-dev-shm-usage'])
        page = browser.new_page()
        page.set_content('<div id="weapon-name"></div><div id="ammo-count"></div><div id="ammo-reserve"></div>')
        result = page.evaluate('''async ([before, after]) => {
            const mods = await Promise.all([before, after].map(s => import('data:text/javascript;charset=utf-8,'+encodeURIComponent(s))));
            const elements = ['weapon-name','ammo-count','ammo-reserve'].map(id=>document.getElementById(id));
            const gun = {name:'Rifle',kind:'rifle'}, slot = {ammo:30,reserve:90};
            function run(mod, frames) {
                for(const el of elements) el.textContent='';
                slot.ammo=30; slot.reserve=90;
                const observer = new MutationObserver(()=>{});
                for (const el of elements) observer.observe(el,{childList:true,characterData:true,subtree:true});
                for(let i=0;i<frames;i++) {
                    slot.ammo=30-(Math.floor(i/60)%30);
                    mod.paintWeaponAmmo(gun,slot);
                }
                const mutations=observer.takeRecords().length;
                observer.disconnect();
                return {mutations, final:elements.map(el=>el.textContent)};
            }
            const out=mods.map(m=>run(m,600));
            if(JSON.stringify(out[0].final)!==JSON.stringify(out[1].final)) throw Error('HUD differs');
            // Timing without MutationObserver overhead, no render or forced layout.
            const samples=[[],[]];
            for(let trial=0;trial<9;trial++) for(const index of [trial%2,1-trial%2]) {
                const mod=mods[index];
                for(const el of elements) el.textContent='';
                const start=performance.now();
                for(let i=0;i<10000;i++) {
                    slot.ammo=30-(Math.floor(i/60)%30);
                    mod.paintWeaponAmmo(gun,slot);
                }
                if(trial) samples[index].push(performance.now()-start);
            }
            const median=a=>{const b=a.slice().sort((x,y)=>x-y); return (b[3]+b[4])/2;};
            return {frames:600, mutation_records:out.map(x=>x.mutations), final:out[0].final,
                    calls_per_timing_sample:10000,samples_ms:samples,median_ms:samples.map(median)};
        }''', [before, after])
        result['chromium'] = browser.version
        browser.close()
        return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--baseline', required=True, type=Path)
    args = parser.parse_args()
    result = dict(platform=platform.platform(), python=platform.python_version(),
                  snapshot=measure_snapshots(args.baseline.resolve()))
    try:
        result['dom'] = measure_dom(args.baseline.resolve())
    except Exception as exc:
        result['dom_error'] = str(exc)
    print(json.dumps(result, indent=2, ensure_ascii=False))


if __name__ == '__main__':
    main()
