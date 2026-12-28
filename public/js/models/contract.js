// Presentation only. Distances are in local model units, independent of collision volumes.
// All descriptors are shared constants. Solvers keep their own mutable vectors.
export const CAMERA_ARM = Object.freeze({
    upper: .46, lower: .43, shoulderX: .21, shoulderY: -.46, shoulderZ: -.15,
    wristY: -.035, wristZ: .075,
    triggerX: .044, triggerY: -.049, triggerZ: .071
});

export const OPERATOR_ARM = Object.freeze({
    upper: .345, lower: .325, shoulderX: .188, shoulderY: .186, shoulderZ: -.014, clavicle: .115
});

export const OPERATOR_CAPACITY = 96;

// A gameplay class can host visually unrelated equipment. Never key Helios by class alone.
export function modelKey(weapon) {
    return weapon.id === 'laser' || weapon.id === 'm4a1' || weapon.id === 'revolver' ? weapon.id : weapon.kind;
}

export const FABRIC = Object.freeze({
    sleeve: 0x344451, skin: 0xe0a573, glove: 0x222b31, cuff: 0x987346, palm: 0x4c5550,
    blue: 0x304e68, red: 0x673a3d
});

export const VANGUARD_SURFACE = Object.freeze({
    graphite: 0x242a31, steel: 0x5c6771, textile: 0x303945,
    slate: 0x414c58, rubber: 0x171d23, palm: 0x2e3740, amber: 0xe99948
});

export function uniformColor(team) {
    if (team === 'blue') return FABRIC.blue;
    if (team === 'red') return FABRIC.red;
    return FABRIC.sleeve;
}

