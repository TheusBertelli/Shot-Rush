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
        const sweep = smoothPhase((t - .30) / .18) * smoothPhase((.70 - t) / .22);
        pose.root[1] += .009 * sweep;
        pose.root[3] -= .055 * sweep;
        pose.root[4] += (kind === 'knife' ? -.09 : .065) * sweep;
    }
}

// One phase for both views. A half cycle is a step. At full speed and when
// crouched the distance matches the sound system. Quiet steps shorten gradually.
function strideRate(speed, crouch) {
    const run = smoothPhase((speed - RULES.slow) / (RULES.sprint - RULES.slow));
    const walk = .87 + .38 * unit(speed / RULES.slow);
    const length = walk + (RULES.runStride - walk) * run;
    const distance = length + (RULES.crouchStride - length) * crouch;
    return Math.PI * speed / distance;
}

export class CameraMotion {
    constructor() {
        this.stride = springState();
        this.lateral = springState();
        this.drive = springState();
        this.pace = springState();
        this.stance = springState();
        this.vertical = springState();
        this.reset();
    }

    reset() {
        this.stride.value = this.stride.velocity = 0;
        this.drive.value = this.drive.velocity = 0;
        this.lateral.value = this.lateral.velocity = 0;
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
        const yaw = player.yaw ?? 0;
        const right = (player.vx ?? 0) * Math.cos(yaw) - (player.vz ?? 0) * Math.sin(yaw);
        const ahead = -(player.vz ?? 0) * Math.cos(yaw) - (player.vx ?? 0) * Math.sin(yaw);
        const moving = !reduced && grounded;
        const drive = moving ? ahead / RULES.sprint : 0;
        spring(this.drive, drive, dt, 19);
        spring(this.lateral, moving ? right / RULES.sprint : 0, dt, 21);
        spring(this.stride, moving && !handling ? unit(speed / RULES.sprint) : 0, dt, 19);
        if (grounded) this.phase = (this.phase + dt * strideRate(speed, crouch)) % (2 * Math.PI);
        spring(this.vertical, reduced || grounded ? 0 : -.029 * Math.max(-1, Math.min(1, vy / RULES.jump)), dt, 24);
        spring(this.stance, reduced ? 0 : crouch, dt, 24);
        spring(this.pace, !reduced && !handling && grounded ? stride : 0, dt, 25);
        return reduced ? 0 : this.pace.value;
    }

    apply(group, focus) {
        const influence = 1 - focus;
        const weight = this.stride.value * (1 - .44 * this.stance.value);
        const lean = this.lateral.value;
        const shift = Math.sin(this.phase) * weight;
        const load = Math.cos(this.phase * 2 - .34) * weight;
        const brake = Math.max(-1, Math.min(1, this.drive.velocity * .11));
        const dip = Math.max(-1, Math.min(1, this.stance.velocity * .12));
        group.position.x += (.014 * shift - .017 * lean - .023 * this.stance.value) * influence;
        group.position.y += (this.vertical.value + .024 * this.stance.value + .008 * load
            - .017 * dip) * influence;
        group.position.z += (.005 * weight * Math.sin(this.phase * 2 - .62) + .012 * brake
            - .018 * this.stance.value) * influence;
        group.rotation.x += (this.vertical.value * 1.9 - .072 * this.pace.value +
            .009 * load - .031 * brake + .038 * this.stance.value) * influence;
        group.rotation.y += (.105 * this.pace.value + .018 * shift - .032 * lean) * influence;
        group.rotation.z += (.026 * shift + .105 * this.stance.value - .06 * lean - .062 * dip) * influence;
    }
}

// Foot placement is expressed in the actor's horizontal frame. Ground contact
// carries the foot backwards. The return stroke clears the floor. The inverse
// pelvis rotation below keeps a planted target independent of the hip twist.
export class OperatorMotion {
    constructor() {
        this.axis = { x: 0, y: 0, z: 0 };
        this.support = springState();
        this.flight = springState();
        this.impact = springState();
        this.reset();
    }

    reset() {
        this.support.value = this.support.velocity = 0;
        this.flight.value = this.flight.velocity = 0;
        this.impact.value = this.impact.velocity = 0;
        this.grounded = true;
        this.fallSpeed = 0;
        this.settled = false;
        this.rest = 0;
        this.collapse = this.shock = this.contactPulse = this.fold = this.turnOut = 0;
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
        const low = unit((RULES.height - (actor.height ?? RULES.height)) / (RULES.height - RULES.crouchHeight));
        const rate = strideRate(speed, low);
        if (ground) this.phase = (this.phase + dt * rate) % (2 * Math.PI);
        const travel = .32 * (1 - .32 * low);
        this.gait = spring(this.support, Math.sqrt(this.pace), dt, 24) * (1 - this.air) * weight;
        // A nearly constant backward velocity near mid-stance reduces foot skating.
        // Ease out near toe-off. The other boot recovers clear of the floor.
        const wave = Math.sin(this.phase);
        this.contact = Math.cos(this.phase);
        const ratio = Math.max(.45, Math.min(1, travel * this.gait * rate / Math.max(.001, speed)));
        this.swing = wave / Math.sqrt(ratio * ratio + (1 - ratio * ratio) * wave * wave);
        this.lateral = pose.side / Math.max(.35, speed);
        this.forward = pose.forward / Math.max(.35, speed);
        this.step = travel * this.gait * this.swing;
        this.turn = (.117 - low * .049) * this.gait * wave;
        this.fall = fall;
        this.side = actor.number % 2 === 0 ? 1 : -1;
        if (fall && (actor.fallX || actor.fallZ)) {
            const c = Math.cos(actor.yaw), s = Math.sin(actor.yaw);
            // Rotate world impulse into the actor's frame. Local -Z faces forward.
            this.axis.x = s * actor.fallX + c * actor.fallZ;
            this.axis.z = s * actor.fallZ - c * actor.fallX;
            if (Math.abs(this.axis.z) > .25) this.side = Math.sign(this.axis.z);
        }
        this.buckle = smoothPhase(fall * 2.5);
    }

    // All envelopes use the authoritative remaining time, so a culled actor can
    // reappear at any point in the motion without starting a second fall.
    collapsePose(v, actor, seconds, crouch) {
        const age = Math.max(0, seconds - actor.respawn);
        const directional = actor.fallX || actor.fallZ;
        const t = directional ? age * .5 / .78 : age;
        const side = this.side;
        const stagger = ((actor.number ?? 0) & 2) ? 1 : -1;
        const hit = smoothPhase(t / .073) * (1 - smoothPhase((t - .073) / .153));
        const drop = smoothPhase((t - .055) / .23);
        const reach = smoothPhase((t - .12) / .254);
        const impact = smoothPhase((t - .344) / .066) * (1 - smoothPhase((t - .41) / .09));
        this.collapse = drop;
        this.shock = hit;
        this.contactPulse = impact;
        this.fold = (.154 - .119 * crouch) * drop * (1 - .57 * reach);
        this.turnOut = side * stagger * reach;
        // Transfer weight through the hips, then the shoulder contacts the floor.
        const roll = this.fall + .118 * smoothPhase((t - .25) / .14) * (1 - smoothPhase((t - .39) / .11));
        if (directional) {
            // Knees give way before the torso accelerates. One damped shoulder
            // rebound, then a fixed resting pose, even on late snapshots.
            const gravity = unit((age - .055) / .58);
            const angle = Math.PI * .5 * gravity * gravity + .062 * hit
                - .055 * Math.sin(Math.PI * unit((age - .635) / .145));
            v.body.rotation.set(0, actor.yaw, 0);
            v.body.rotateOnAxis(this.axis, angle);
            // On a diagonal, roll around the spine onto the nearest broad
            // support plane. This keeps the fall heading but levels the limbs.
            this.rest = smoothPhase((age - .28) / .42);
            const flat = Math.abs(this.axis.x) >= Math.abs(this.axis.z);
            this.downX = flat ? 0 : -Math.sign(this.axis.z);
            this.downZ = flat ? Math.sign(this.axis.x) : 0;
            const twist = Math.atan2(-this.axis.z, this.axis.x) - Math.atan2(this.downX, this.downZ);
            v.body.rotateY(Math.atan2(Math.sin(twist), Math.cos(twist)) * this.rest +
                this.turnOut * (.17 - .14 * this.rest));
            v.root.position.x += .105 * actor.fallX * drop;
            v.root.position.z += .105 * actor.fallZ * drop;
        } else {
            v.body.rotation.z = side * Math.PI * .5 * roll;
            v.body.rotation.y += this.turnOut * .21;
            v.body.rotation.x = stagger * (.115 * hit - .18 * reach + .048 * impact);
        }
        v.hips.position.y -= this.fold;
        v.hips.position.z += .087 * drop;
        v.belt.position.y -= this.fold;
        v.belt.position.z += .052 * drop;
        v.belt.rotation.z += side * (.13 * drop - .085 * reach);
        const sink = this.fold + .037 * impact;
        const bow = .074 * hit - .098 * drop - .054 * impact;
        v.chest.position.y -= sink;
        v.chest.position.z = bow;
        v.chest.position.x = side * (.047 * hit - .068 * drop + .062 * reach);
        v.shell.rotation.x += .24 * hit - .27 * drop + .12 * reach;
        v.shell.rotation.y += this.turnOut * .22;
        v.shell.rotation.z += side * (.17 * hit - .22 * drop + .17 * reach);
        v.head.position.y -= sink + .028 * reach;
        v.head.position.z = bow + .038 * hit - .061 * reach;
        v.head.position.x = v.chest.position.x + side * (.042 * hit - .036 * impact);
        v.head.rotation.x += .24 * hit - .21 * reach + .075 * impact;
        v.head.rotation.y -= .36 * this.turnOut;
        if (directional) {
            // Let hips and head follow the shoulder onto the ground. Keep an
            // anatomical spine length even when the hit came during a crouch.
            const rest = this.rest;
            const lateral = this.downX;
            v.hips.position.y += (.76 - v.hips.position.y) * rest;
            v.hips.position.z *= 1 - rest;
            v.hips.position.x += (.08 * lateral - v.hips.position.x) * rest;
            v.belt.position.lerp(v.hips.position, rest);
            v.belt.position.y += .045 * rest;
            v.chest.position.y += (1.21 - v.chest.position.y) * rest;
            v.chest.position.x *= 1 - rest;
            v.chest.position.z *= 1 - rest;
            v.head.position.y += (1.56 - v.head.position.y) * rest;
            v.head.position.z += (.02 * this.downZ - v.head.position.z) * rest;
            v.head.position.x += (.11 * lateral - v.head.position.x) * rest;
            v.neck.position.y += (1.42 - v.neck.position.y + sink + .014 * reach) * rest;
            v.head.rotation.x += this.axis.x * (.16 * hit - .14 * impact);
            v.head.rotation.z -= this.axis.z * (.22 * hit - .13 * impact);
            v.shell.rotation.x += this.axis.x * (.17 * hit + .14 * drop - .11 * reach);
        }
        v.neck.position.y -= sink + .014 * reach;
        v.neck.position.x = (v.chest.position.x + v.head.position.x) * .5;
        v.neck.position.z = (v.chest.position.z + v.head.position.z) * .5;
    }

    pelvis(v, crouch) {
        const load = this.gait * this.contact;
        const compression = this.dip + .11 * this.buckle * (1 - crouch * .65);
        const y = .795 - .455 * crouch - compression - .032 * this.air
            + .006 * this.gait - .046 * this.step * this.step / (.32 * .32);
        const z = .12 * crouch + .055 * this.buckle + .35 * this.dip;
        const x = (.026 + .015 * crouch) * load;
        v.hips.position.set(x, y, z);
        v.hips.rotation.y = this.turn;
        v.belt.position.set(x, y + .045, z * .4);
        v.belt.rotation.set(0, this.turn * .72, load * .047);
        this.sin = Math.sin(this.turn);
        this.cos = Math.cos(this.turn);
    }

    foot(limb, hips, crouch, hipX, ankle) {
        const sign = limb.sign;
        const step = this.step * sign;
        const flight = Math.max(0, -this.contact * sign);
        const lift = flight * flight * (.035 + .093 * this.pace * this.pace) * this.gait * (1 - .52 * crouch);
        const stance = hipX + .042 * crouch + .045 * Math.abs(this.lateral) * this.gait;
        const x = sign * (stance + .021 * flight * this.gait)
            - .074 * Math.tanh(step * this.lateral / .074) - hips.position.x;
        const z = step * this.forward - hips.position.z - sign * this.air * .136
            + this.buckle * (.052 + sign * this.side * .105);
        const y = ankle + lift + this.air * (.123 + .044 * sign) - hips.position.y;
        limb.target.set(x * this.cos - z * this.sin, y, x * this.sin + z * this.cos);
        if (this.collapse > 0) {
            // The trailing boot folds under the thigh while the other leg extends.
            const trail = sign === this.side;
            limb.target.z += (trail ? .21 : -.083) * this.collapse;
            limb.target.y += (trail ? .157 : .028) * this.collapse + .027 * this.contactPulse;
            limb.target.x += sign * .044 * this.collapse;
        }
        if (this.rest) {
            const rest = this.rest;
            const prone = this.downZ < 0;
            const lateral = this.downX !== 0;
            const near = this.downX === sign;
            const x = sign * (lateral ? .115 : .176) + .036 * this.downX;
            const z = lateral ? (near ? -.045 : .21) : .047 * this.downZ;
            const y = lateral ? (near ? -.745 : -.616) : prone ? -.772 : sign === this.side ? -.683 : -.749;
            limb.target.x += (x - limb.target.x) * rest;
            limb.target.y += (y - limb.target.y) * rest;
            limb.target.z += (z - limb.target.z) * rest;
        }
        limb.ankle.rotation.set(lift * (-sign * this.swing * 3.6 - .72) - this.air * .31,
            -this.turn - sign * (.048 + crouch * .13 + .19 * this.collapse), sign * this.buckle * .24);
    }
}
