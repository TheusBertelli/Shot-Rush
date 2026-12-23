import { blocked } from '../engine/physics.js';
import { clearRound } from './round-presentation.js';

let frame = 0, timeout = 0;
export function cancelFinish() {
    if (frame) cancelAnimationFrame(frame);
    if (timeout) clearTimeout(timeout);
    frame = timeout = 0;
    clearRound();
}

export function finishRate(progress) {
    return .09 + .45 * (1 - Math.min(1, Math.max(0, progress))) ** 2;
}

// The final packet may already contain the last casualty before interpolation catches up.
export function finishActors(items, players) {
    return items.map(actor => {
        const final = players?.find(p => p.id === actor.netId);
        return final ? { ...actor, ...final, visual: actor.visual, arsenal: actor.arsenal, id: actor.id } : { ...actor };
    });
}

function advance(actor, dt, map) {
    if (actor.hp <= 0) {
        if (actor.respawn > 0) actor.respawn = Math.max(.001, actor.respawn - dt);
        return;
    }
    const x = actor.x + (actor.vx || 0) * dt, z = actor.z + (actor.vz || 0) * dt;
    if (!blocked(map, x, z, actor.y, actor.height)) {
        actor.x = x;
        actor.z = z;
    }
    const damping = Math.exp(-6 * dt);
    actor.vx = (actor.vx || 0) * damping;
    actor.vz = (actor.vz || 0) * damping;
}

// Keep the last rendered viewpoint, including scope or spectator. Only visual time advances.
export function finishShot({ duel, renderer, visuals, settings, player, players, map, effects,
    viewmodel, arsenal, alive, ads }, complete) {
    const done = () => {
        cancelFinish();
        complete();
    };
    const reduced = settings.reducedMotion || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (duel || reduced || !renderer || !visuals) {
        timeout = setTimeout(done, duel ? 1550 : 320);
        return;
    }
    const cast = finishActors(visuals.items, players);
    const camera = renderer.camera, fov = camera.fov;
    const start = performance.now();
    let last = start;
    const duration = 1280;
    const tick = now => {
        const u = Math.max(0, Math.min(1, (now - start) / duration));
        const elapsed = now - last;
        if (u < 1 && (elapsed <= 0 || (settings.fpsLimit > 0 && elapsed + .5 < 1000 / settings.fpsLimit))) {
            frame = requestAnimationFrame(tick);
            return;
        }
        const dt = Math.min(.075, elapsed / 1000 * finishRate((u + (last - start) / duration) / 2));
        last = now;
        const original = visuals.items;
        try {
            for (const actor of cast) advance(actor, dt, map);
            camera.fov = fov * (1 - .055 * u * u * (3 - 2 * u));
            camera.updateProjectionMatrix();
            effects.tick(dt);
            effects.updateLocalGlow();
            effects.flush();
            visuals.items = cast;
            visuals.tick(dt, player, settings.bloom, camera, renderer.renderer.domElement.height);
            effects.flushRemoteTraces(visuals);
            renderer.renderPrepared();
            if (alive && viewmodel && arsenal) {
                viewmodel.update(dt, arsenal, player, ads, 0, 0, 0);
                viewmodel.render(renderer.renderer, camera.aspect);
            }
            renderer.present();
        } catch (error) {
            console.warn('Finish frame', error);
            return done();
        } finally {
            visuals.items = original;
        }
        if (u < 1) frame = requestAnimationFrame(tick);
        else done();
    };
    frame = requestAnimationFrame(tick);
    // A hidden browser window can suspend RAF during the final frame.
    timeout = setTimeout(done, duration + 120);
}
