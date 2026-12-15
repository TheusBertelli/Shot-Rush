"""Bounded, ordered per-WebSocket delivery. No network awaits in simulation."""
import asyncio
import json
from collections import deque

MAX_MESSAGES = 64
MAX_BYTES = 512 * 1024
MAX_EVENTS = 256
SEND_TIMEOUT = .3
CLOSE_TIMEOUT = .2


class Outbox:
    def __init__(self, ws, stats):
        self.ws, self.stats = ws, stats
        self.queue = deque()
        self.bytes = 0
        self.ready = asyncio.Event()
        self.idle = asyncio.Event()
        self.idle.set()
        self.failed = False
        self.stopped = False
        self.task = asyncio.create_task(self.run())

    def enqueue(self, msg):
        if self.failed or self.stopped:
            return
        snapshot = msg.get('t') == 'snapshot'
        match_id = msg.get('matchId') if snapshot else None
        # Coalesce only contiguous snapshots of the same match. Control messages
        # are FIFO barriers (session, start, stop, chat, etc.). Preserve events.
        old = self.queue[-1] if snapshot and self.queue and self.queue[-1][0] == match_id and match_id is not None else None
        if old is not None:
            events = json.loads(old[1]).get('events', []) + msg.get('events', [])
            if len(events) > MAX_EVENTS:
                self.fail()
                return
            msg = {**msg, 'events': events}
        elif snapshot and len(msg.get('events', [])) > MAX_EVENTS:
            self.fail()
            return
        # Freeze mutable Match fields (slots, scores, event data) before yielding.
        raw = json.dumps(msg, separators = (',', ':'), allow_nan = False)
        size = len(raw)  # JSON defaults to ASCII escaping, so bytes == chars.
        if self.bytes + size - (old[2] if old else 0) > MAX_BYTES or len(self.queue) + (0 if old else 1) > MAX_MESSAGES:
            self.fail()
            return
        if old:
            self.queue.pop()
            self.bytes -= old[2]
            self.stats['coalescedSnapshots'] += 1
        self.queue.append((match_id, raw, size))
        self.bytes += size
        self.stats['queuePeakBytes'] = max(self.stats['queuePeakBytes'], self.bytes)
        self.idle.clear()
        self.ready.set()

    def fail(self):
        if not self.failed:
            self.failed = True
            self.stats['slowDisconnects'] += 1
            self.queue.clear()
            self.bytes = 0
            self.ready.set()

    def stop(self):
        self.stopped = True
        self.queue.clear()
        self.bytes = 0
        self.task.cancel()
        self.idle.set()

    async def run(self):
        try:
            while not self.failed and not self.stopped:
                if not self.queue:
                    self.idle.set()
                    self.ready.clear()
                    await self.ready.wait()
                    continue
                _, raw, size = self.queue.popleft()
                self.bytes -= size
                try:
                    await asyncio.wait_for(self.ws.send(raw), SEND_TIMEOUT)
                except asyncio.TimeoutError:
                    self.fail()
                except Exception:
                    # A normal socket closure is not a slow-client timeout.
                    self.failed = True
            if self.failed and not self.stopped:
                try:
                    await asyncio.wait_for(self.ws.close(code = 1013, reason = 'Network backpressure'), CLOSE_TIMEOUT)
                except Exception:
                    transport = getattr(self.ws, 'transport', None)
                    if transport is not None:
                        transport.abort()
        finally:
            self.queue.clear()
            self.bytes = 0
            self.idle.set()
