import { createServer } from 'node:net';
// Test reservations must never hold HTTP probes open. Close even if a client
// connected unexpectedly, and keep cleanup bounded so it cannot hide failures.
export async function reservePort(host = '0.0.0.0') {
    const server = createServer(socket => {
        socket.on('error', () => {
        });
        socket.destroy();
    });
    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, host, () => {
            server.removeListener('error', reject);
            resolve();
        });
    });
    let closing;
    return { server, port: server.address().port, close() {
            return closing ??= new Promise((resolve, reject) => {
                const timer = setTimeout(() => reject(Error('Timeout ao liberar a porta de teste.')), 3000);
                server.close(error => {
                    clearTimeout(timer);
                    if (error)
                        reject(error);
                    else
                        resolve();
                });
            });
        } };
}
export async function withCleanup(action, cleanup) {
    let failure;
    try {
        return await action();
    }
    catch (error) {
        failure = error;
        throw error;
    }
    finally {
        try {
            await cleanup();
        }
        catch (error) {
            if (failure)
                throw new AggregateError([failure, error], 'Falha no teste e na limpeza.');
            throw error;
        }
    }
}
export async function verifyWebSocket(origin) {
    const ws = new WebSocket(origin.replace('http:', 'ws:') + '/ws');
    try {
        await new Promise((resolve, reject) => {
            const finish = error => {
                clearTimeout(timer);
                error ? reject(error) : resolve();
            };
            const timer = setTimeout(() => finish(Error('WS timeout')), 3000);
            ws.addEventListener('open', () => {
                try {
                    ws.send('{"t":"hello","v":1}');
                }
                catch (error) {
                    finish(error);
                }
            }, { once: true });
            ws.addEventListener('message', e => {
                try {
                    if (JSON.parse(e.data).t !== 'welcome')
                        throw Error('Resposta WS inválida');
                    finish();
                }
                catch (error) {
                    finish(error);
                }
            }, { once: true });
            ws.addEventListener('error', () => finish(Error('WS indisponível')), { once: true });
            ws.addEventListener('close', () => finish(Error('WS encerrou antes do welcome')), { once: true });
        });
    }
    finally {
        ws.close();
    }
}
