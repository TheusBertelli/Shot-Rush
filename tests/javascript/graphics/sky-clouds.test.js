import test from 'node:test';
import assert from 'node:assert/strict';
import { arenaAtmosphere, ATMOSPHERES, skyLightUV } from '../../../public/js/engine/atmosphere.js';
import { cloudPanorama } from '../../../public/js/engine/sky-clouds.js';

const width = 512, height = 256;
function bake(profile) {
    const data = new Uint8ClampedArray(width * height * 2);
    for (let i = 3; i < data.length; i += 4) data[i] = 255;
    let uploads = 0;
    cloudPanorama({
        getImageData(x, y, w, h) {
            assert.deepEqual([x, y, w, h], [0, 0, width, height / 2]);
            return { data };
        },
        putImageData(image, x, y) {
            assert.equal(image.data, data);
            assert.equal(x + y, 0);
            uploads++;
        }
    }, width, height, profile);
    assert.equal(uploads, 1);
    return data;
}
const profile = theme => arenaAtmosphere({ theme, blocks: [], ramps: [], width: 10, depth: 10 });

test('sky generator is stable per theme and places the disc on the lighting vector', () => {
    for (const theme of Object.keys(ATMOSPHERES)) {
        const p = profile(theme), image = bake(p);
        assert.deepEqual(bake(p), image);
        const [u, v] = skyLightUV(p.position);
        const center = 4 * (Math.floor(v * height) * width + Math.floor(u * width));
        assert.ok(image[center] > 185 && image[center+1] > 192, theme);
        assert.equal(image[center+2] > image[center], theme === 'neon', theme);
        const sky = new Set();
        for (let i = 0; i < image.length; i += 4) {
            assert.equal(image[i+3], 255);
            sky.add(image[i]);
        }
        assert.ok(sky.size > 40, theme);
    }
});

test('disc and cloud layer wrap across the panorama seam without changing the horizon', () => {
    const bytes = bake({ ...profile('industrial'), position: [-1, 1, 0] });
    const row = Math.floor(height * .25) * width * 4;
    assert.equal(bytes[row], 255);
    assert.equal(bytes[row + 4 * (width - 1)], 255);
    let total = 0;
    for (let i = 0; i < height / 2; i++) {
        const start = i * width * 4;
        total += Math.abs(bytes[start] - bytes[start + 4 * (width-1)]);
    }
    assert.ok(total / (height/2) < 16);
    assert.ok(bytes[bytes.length - 4] < 2);
});
