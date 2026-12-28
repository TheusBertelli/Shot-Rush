"""Bake transparent side views of the current game meshes. Start server.app first."""
import base64
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2] / 'public' / 'armory'
RENDER = """async () => {
    const T = await import('/vendor/three.module.js');
    const { ViewModel } = await import('/js/weapons/viewmodel.js');
    const { WEAPONS } = await import('/js/weapons/config.js');
    const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(768, 320);
    const view = new ViewModel();
    const stage = new T.Scene();
    stage.add(new T.HemisphereLight(0xf3f8ff, 0xbac8df, 3.3));
    for (const [x, y, z, color, power] of [
        [2, 4, 1, 0xffe2bf, 4.6], [-2, 3, -3, 0xb4d8ff, 6.8],
        [3, -1, -1, 0xe4edff, 1.9]
    ]) {
        const light = new T.DirectionalLight(color, power);
        light.position.set(x,y,z);
        stage.add(light);
    }
    const result = {};
    for (const [index, weapon] of WEAPONS.entries()) {
        view.update(0, {index, weapon, drawLeft:0, reloadLeft:0, attackAge:Infinity, recoil:0},
            {vx:0,vz:0,yaw:0,grounded:true},false,0,0,0);
        const m = view.models[index];
        const root = m.tool || m.g;
        for (const arm of m.arms) {
            for (const part of [arm.h,arm.upper,arm.lower,arm.cuff]) part.visible = false;
        }
        stage.add(root);
        root.position.set(0, 0, 0);
        root.rotation.set(0, 0, weapon.kind === 'knife' ? -1.37 : 0);
        // Show the feed belt while keeping the catalog's common muzzle direction.
        if (weapon.kind === 'lmg') root.scale.x = -1;
        root.updateMatrixWorld(true);
        const camera = new T.OrthographicCamera(-1,1,1,-1,.01,10);
        camera.position.set(3,.52,.40);
        camera.lookAt(0,0,0);
        camera.updateMatrixWorld();
        const bounds = new T.Box3();
        const v = new T.Vector3();
        root.traverseVisible(n => {
            if (!n.isMesh) return;
            const p = n.geometry.attributes.position;
            for (let j=0; j<p.count; j++) {
                v.fromBufferAttribute(p,j).applyMatrix4(n.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
                bounds.expandByPoint(v);
            }
        });
        const d = bounds.getSize(v);
        const half = Math.max(d.x/2.4, d.y) * .525;
        const center = bounds.getCenter(v);
        camera.left = center.x - 2.4*half;
        camera.right = center.x + 2.4*half;
        camera.top = center.y + half;
        camera.bottom = center.y - half;
        camera.updateProjectionMatrix();
        renderer.render(stage,camera);
        result[weapon.id] = renderer.domElement.toDataURL('image/webp', .96).split(',')[1];
        stage.remove(root);
    }
    renderer.dispose();
    return result;
}"""

if __name__ == '__main__':
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
                                             args=['--enable-unsafe-swiftshader'])
        page = browser.new_page()
        page.goto('http://127.0.0.1:3000/api/status')
        assets = page.evaluate(RENDER)
        ROOT.mkdir(exist_ok=True)
        for name, payload in assets.items():
            data = base64.b64decode(payload)
            assert data[8:12] == b'WEBP'
            (ROOT / (name + '.webp')).write_bytes(data)
        browser.close()
