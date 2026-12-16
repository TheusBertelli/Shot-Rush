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

// The server supplies ascending event IDs. Consume duplicates/backlog without replaying UI/audio.
export function consumeSnapshotEvents(events, lastEvent, suppress, visit) {
    for (const event of events) {
        if (event.eventId > lastEvent) {
            lastEvent = event.eventId;
            if (!suppress) visit(event);
        }
    }
    return lastEvent;
}
