// Generation metadata is optional for compatibility with protocol 1.
// Filtering applies only to local presentation, never to authoritative damage or scores.
export function currentActorEvent(event, actor) {
    return !!actor && (event.actorGen == null || event.actorGen === actor.gen);
}
export function currentTargetEvent(event, target) {
    return !!target && (event.targetGen == null || event.targetGen === target.gen);
}
export function hasFreshHurt(events, lastEvent, id, target) {
    return events.some(e => e.eventId > lastEvent && e.type === 'hurt' && e.target === id && currentTargetEvent(e, target));
}
