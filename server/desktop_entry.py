"""Desktop-only parent lifetime adapter and structured startup errors."""
import asyncio
import errno
import os
import socket
import sys
import threading
from .app import main

def desktop_socket():
    """Reserve the actual game listener, without Windows address sharing."""
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        if os.name == 'nt':
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        else:
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        try:
            sock.bind((os.getenv('HOST', '127.0.0.1'), int(os.getenv('PORT', '3000'))))
        except OSError as exc:
            # Windows can report access denied for an exclusive or reserved port.
            # Treat this only at bind time; do not classify unrelated I/O errors.
            if os.name == 'nt' and (getattr(exc, 'winerror', None) == 10013 or exc.errno == 10013):
                print('AFTERGLOW_BIND_IN_USE (Windows 10013: porta indisponível)', file = sys.stderr, flush = True)
                raise SystemExit(48) from None
            raise
        sock.setblocking(False)
        return sock
    except BaseException:
        sock.close()
        raise


async def run():
    with desktop_socket() as sock:
        await run_with_socket(sock)


async def run_with_socket(sock):
    loop = asyncio.get_running_loop()
    task = asyncio.create_task(main(listen_socket = sock))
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
    threading.Thread(target = watch_parent, daemon = True).start()
    try:
        await task
    except asyncio.CancelledError:
        pass

if __name__ == '__main__':
    try:
        asyncio.run(run())
    except OSError as exc:
        if exc.errno in (errno.EADDRINUSE, 10048) or getattr(exc, 'winerror', None) == 10048:
            print('AFTERGLOW_BIND_IN_USE', file = sys.stderr, flush = True)
            sys.exit(48)
        raise
