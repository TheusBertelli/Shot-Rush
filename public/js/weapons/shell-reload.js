// Reload timing is simulation time; slots remain the source of truth.
export const shellsMissing = (w, s) => Math.min(w.mag - s.ammo, s.reserve);
export const reloadDuration = (w, s) => w.reloadPerShell ? w.reloadStart + shellsMissing(w, s) * w.reloadPerShell + w.reloadEnd : w.reload;
export function advanceShellReload(a, w, s, dt, action, emit = () => {
}) {
    const before = a.reloadLeft, end = w.reloadEnd, per = w.reloadPerShell;
    if (before > end + 1e-8 && s.ammo > 0 && (action.press || action.fire) && !action.reload) {
        a.reloadLeft = end;
        a.buffer = end + .11;
        emit(3);
        return;
    }
    a.reloadLeft = Math.max(0, before - dt);
    if (a.reloadTotal && before > a.reloadTotal - w.reloadStart + 1e-8 && a.reloadLeft <= a.reloadTotal - w.reloadStart + 1e-8)
        emit(1);
    const missing = shellsMissing(w, s), threshold = end + (missing - 1) * per;
    if (missing > 0 && before > threshold + 1e-8 && a.reloadLeft <= threshold + 1e-8 && before > end + 1e-8) {
        s.ammo++;
        s.reserve--;
        emit(2);
        if (shellsMissing(w, s) === 0)
            emit(3);
    }
    if (!a.reloadLeft)
        emit(0);
}
