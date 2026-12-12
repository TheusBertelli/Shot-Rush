"""Desktop-only parent lifetime adapter; the original server remains unchanged."""
import asyncio
import sys
import threading
from .app import main

async def run():
    loop = asyncio.get_running_loop()
    task = asyncio.create_task(main())
    def watch_parent():
        try:
            while sys.stdin.buffer.read(4096):
                pass
        finally:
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
    asyncio.run(run())
