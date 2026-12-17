// Presentation only. Never write to an actor, snapshot, input or weapon state.
import { RULES } from '../engine/movement-rules.js';
import { spring, springState } from '../weapons/visual-ik.js';

const unit = x => Math.max(0, Math.min(1, x));

export function smoothPhase(x) {
    const t = unit(x);
    return t * t * (3 - 2 * t);
}

// Elapsed time is reconstructed from the match countdown, even after culling.
// The body settles in half a second, independently of the time left to spawn.
export function fallProgress(remaining, seconds = 2) {
    return smoothPhase((seconds - remaining) / .5);
}

export function fallingEye(eye, remaining, seconds) {
    return eye + (.32 - eye) * fallProgress(remaining, seconds);
}

// Bend the path of the *held* cell around the shoulder. At both ends of the
// transfer the offset and its derivative vanish. The hand still follows the socket.
export function refineHandling(pose, kind) {
    const t = pose.progress;
    if (pose.state === 'reload') {
        if (kind === 'launcher') {
            const lift = smoothPhase(pose.mag[2] / .25);
            pose.mag[0] += .055 * lift;
            pose.mag[1] += .135 * lift;
            pose.mag[2] -= .055 * lift;
        }
        if (kind !== 'shotgun') {
            const pull = smoothPhase((t - .26) / .16) * smoothPhase((.58 - t) / .16);
            const seat = smoothPhase((t - .59) / .09) * smoothPhase((.79 - t) / .11);
            pose.root[1] += .016 * pull - .012 * seat;
            pose.root[5] += .078 * pull - .043 * seat;
        }
    } else if (pose.state === 'inspect') {
        const roll = smoothPhase((t - .24) / .28) * smoothPhase((.86 - t) / .34);
        const side = kind === 'knife' ? -1 : 1;
        pose.root[0] += .048 * side * roll;
        pose.root[4] += .23 * side * roll;
        pose.root[5] += .32 * side * roll;
    }
}

export class CameraMotion {
    constructor() {
        this.pace = springState();
        this.stance = springState();
        this.vertical = springState();
        this.reset();
    }

    reset() {
        this.pace.value = this.pace.velocity = 0;
        this.stance.value = this.stance.velocity = 0;
        this.vertical.value = this.vertical.velocity = 0;
        this.phase = 0;
        this.grounded = true;
        this.fallSpeed = 0;
    }

    update(player, dt, reduced, handling) {
        const speed = Math.hypot(player.vx ?? 0, player.vz ?? 0);
        const grounded = player.grounded !== false;
        const vy = player.vy ?? 0;
        const stride = smoothPhase((speed - RULES.slow) / (RULES.sprint - RULES.slow));
        const crouch = unit((RULES.height - (player.height ?? RULES.height)) /
            (RULES.height - RULES.crouchHeight));
        if (!reduced && grounded && !this.grounded) {
            this.vertical.velocity -= 2.1 * this.fallSpeed;
        }
        this.grounded = grounded;
        this.fallSpeed = grounded ? 0 : unit(-vy / RULES.jump);
        if (grounded) this.phase = (this.phase + speed * dt * 2.2) % (2 * Math.PI);
        spring(this.vertical, reduced || grounded ? 0 : -.029 * Math.max(-1, Math.min(1, vy / RULES.jump)), dt, 24);
        spring(this.stance, reduced ? 0 : crouch, dt, 24);
        spring(this.pace, !reduced && !handling && grounded ? stride : 0, dt, 25);
        return reduced ? 0 : this.pace.value;
    }

    apply(group, focus, handling) {
        const influence = (1 - focus) * (handling ? .32 : 1);
        const shift = Math.cos(this.phase) * this.pace.value;
        group.position.x += (.019 * shift - .014 * this.stance.value) * influence;
        group.position.y += (this.vertical.value + .018 * this.stance.value) * influence;
        group.rotation.x += (this.vertical.value * 1.9 - .044 * this.pace.value) * influence;
        group.rotation.y += (.058 * this.pace.value + .025 * shift) * influence;
        group.rotation.z += (.042 * shift + .052 * this.stance.value) * influence;
    }
}

// Foot placement is expressed in the actor's horizontal frame. Ground contact
// carries the foot backwards. The return stroke clears the floor. The inverse
// pelvis rotation below keeps a planted target independent of the hip twist.
export class OperatorMotion {
    constructor() {
        this.flight = springState();
        this.impact = springState();
        this.reset();
    }

    reset() {
        this.flight.value = this.flight.velocity = 0;
        this.impact.value = this.impact.velocity = 0;
        this.grounded = true;
        this.fallSpeed = 0;
        this.settled = false;
        this.phase = 0;
    }

    update(actor, pose, dt, fall) {
        const ground = actor.grounded !== false;
        if (ground && !this.grounded) this.impact.velocity = 3.6 * this.fallSpeed;
        this.grounded = ground;
        this.fallSpeed = ground ? 0 : unit(-(actor.vy ?? 0) / RULES.jump);
        const weight = 1 - fall;
        this.air = spring(this.flight, ground ? 0 : 1, dt, 28) * weight;
        this.dip = spring(this.impact, 0, dt, 22) * weight;
        const speed = Math.hypot(pose.side, pose.forward);
        this.pace = unit(speed / RULES.sprint);
        if (ground) this.phase = (this.phase + dt * Math.min(18, speed * 4.5)) % (2 * Math.PI);
        this.gait = Math.sqrt(this.pace) * (1 - this.air) * weight;
        this.swing = Math.sin(this.phase);
        this.contact = Math.cos(this.phase);
        this.lateral = pose.side / Math.max(.001, speed);
        this.forward = pose.forward / Math.max(.001, speed);
        this.turn = .102 * this.gait * this.swing;
        this.fall = fall;
        this.side = actor.number % 2 === 0 ? 1 : -1;
        this.buckle = smoothPhase(fall * 2.5);
    }

    pelvis(v, crouch) {
        const load = this.gait * this.contact;
        const compression = this.dip + .11 * this.buckle * (1 - crouch * .65);
        const y = .795 - .455 * crouch - compression - .032 * this.air
            + .012 * this.gait - .034 * this.swing * this.swing * this.gait;
        const z = .12 * crouch + .055 * this.buckle + .35 * this.dip;
        const x = -.024 * load;
        v.hips.position.set(x, y, z);
        v.hips.rotation.y = this.turn;
        v.belt.position.set(x, y + .045, z * .4);
        v.belt.rotation.set(0, this.turn * .72, load * .047);
        this.sin = Math.sin(this.turn);
        this.cos = Math.cos(this.turn);
    }

    foot(limb, hips, crouch, hipX, ankle) {
        const sign = limb.sign;
        const step = this.swing * sign * .225 * this.gait * (1 - .46 * crouch);
        const flight = Math.max(0, -this.contact * sign);
        const lift = flight * flight * .112 * this.gait * (1 - .48 * crouch);
        const x = sign * hipX - step * this.lateral - hips.position.x;
        const z = step * this.forward - hips.position.z - sign * this.air * .136
            + this.buckle * (.052 + sign * this.side * .105);
        const y = ankle + lift + this.air * (.123 + .044 * sign) - hips.position.y;
        limb.target.set(x * this.cos - z * this.sin, y, x * this.sin + z * this.cos);
        limb.ankle.rotation.set(-lift * 1.25 - this.air * .31, -this.turn, sign * this.buckle * .24);
    }
}
