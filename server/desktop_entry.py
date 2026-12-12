"""Desktop-only parent lifetime adapter and structured startup errors."""
import asyncio
import errno
import os
import sys
import threading
from .app import main

async def run():
    loop = asyncio.get_running_loop()
    task = asyncio.create_task(main())
    # Use a separate raw descriptor: a daemon blocked on BufferedReader at
    # interpreter shutdown can abort Python (especially after a bind failure).
    fd = os.dup(sys.stdin.fileno())
    def watch_parent():
        try:
            while os.read(fd, 4096):
                pass
        except OSError:
            pass
        finally:
            os.close(fd)
            try:
                loop.call_soon_threadsafe(task.cancel)
            except RuntimeError:
                pass
    threading.Thread(target=watch_parent, daemon=True).start()
    try:
        await task
    except asyncio.CancelledError:
        pass

if __name__ == '__main__':
    try:
        asyncio.run(run())
    except OSError as exc:
        if exc.errno in (errno.EADDRINUSE, 10048) or getattr(exc, 'winerror', None) == 10048:
            print('AFTERGLOW_BIND_IN_USE', file=sys.stderr, flush=True)
            sys.exit(48)
        raise
