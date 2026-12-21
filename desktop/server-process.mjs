import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { isIP } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
export const PORT = 3000;
export const DESKTOP_PORTS = Object.freeze([3000, 3001, 3002, 3003, 3004, 3005]);
export class PortInUseError extends Error {
    constructor(port) {
        super(`A porta ${port} está em uso.`);
        this.name = 'PortInUseError';
        this.code = 'PORT_IN_USE';
    }
}
export function lanOrigin(value) {
    const match = /^(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})(?::(\d{1,5}))?$/.exec(String(value).trim());
    if (!match || isIP(match[1]) !== 4)
        throw Error('Informe um IPv4 privado válido, por exemplo 192.168.1.10:3000.');
    const [a, b] = match[1].split('.').map(Number);
    if (!(a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)))
        throw Error('Somente endereços IPv4 de redes privadas são aceitos.');
    const port = Number(match[2] || PORT);
    if (port < 1 || port > 65535)
        throw Error('Porta inválida.');
    return `http://${match[1]}:${port}`;
}
export function allowsRequest(value, origin) {
    try {
        const u = new URL(value), allowed = new URL(origin);
        if (u.username || u.password)
            return false;
        return u.origin === allowed.origin || (u.protocol === 'ws:' && u.host === allowed.host && u.pathname === '/ws');
    }
    catch {
        return false;
    }
}
export function pythonCommand(packaged, resources) {
    if (packaged) {
        const exe = join(resources, 'python', 'python.exe');
        if (!existsSync(exe))
            throw Error('Python integrado ausente. Reinstale o pacote desktop.');
        return { exe, args: [] };
    }
    for (const [exe, args] of (process.platform === 'win32' ? [['python', []], ['py', ['-3']]] : [['python3', []], ['python', []]])) {
        const r = spawnSync(exe, [...args, '-c', 'import sys; sys.exit(0 if sys.version_info >= (3,10) else 1)'], { windowsHide: true, timeout: 5000, stdio: 'ignore' });
        if (r.status === 0)
            return { exe, args };
    }
    throw Error('Python 3.10 ou superior não encontrado. Necessário somente no modo de desenvolvimento.');
}
export async function checkServer(origin, { requireAssets = true, version = '1.0.0' } = {}) {
    const response = await fetch(`${origin}/api/status`, { signal: AbortSignal.timeout(2000), redirect: 'error' });
    if (!response.ok)
        throw Error(`HTTP ${response.status}`);
    const s = await response.json();
    if (s.version !== version || s.protocol !== 1 || s.mode !== 'lan')
        throw Error('Servidor incompatível com o protocolo LAN do Shot Rush.');
    if (requireAssets && !s.threeReady)
        throw Error('Three.js não encontrado no servidor. Execute a preparação dos assets.');
    return s;
}
export class GameServer {
    constructor({ root, command, port = PORT, log = () => {
    }, onUnexpectedExit = () => {
    } }) {
        Object.assign(this, { root, command, port, log, onUnexpectedExit });
        this.child = null;
        this.ready = false;
        this.stopping = null;
    }
    async start({ lan = false, requireAssets = true } = {}) {
        if (this.child || this.stopping)
            throw Error('Servidor já iniciado.');
        const origin = `http://127.0.0.1:${this.port}`;
        const child = spawn(this.command.exe, [...this.command.args, '-B', '-u', '-m', 'server.desktop_entry'], {
            cwd: this.root, env: { ...process.env, HOST: lan ? '0.0.0.0' : '127.0.0.1', PORT: String(this.port), PYTHONUTF8: '1' }, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe']
        });
        this.child = child;
        this.ready = false;
        let output = '', error = null, started = false;
        child.stdin.on('error', () => {
        });
        child.on('error', e => {
            error = e;
        });
        child.stdout.on('data', buf => {
            const text = buf.toString();
            output = (output + text).slice(-4096);
            this.log(text);
            if (output.includes(`Local: ${origin}`))
                started = true;
        });
        child.stderr.on('data', buf => {
            const text = buf.toString();
            output = (output + text).slice(-4096);
            this.log(text);
        });
        child.once('close', (code) => {
            if (this.child === child) {
                this.child = null;
                const unexpected = this.ready;
                this.ready = false;
                if (unexpected)
                    this.onUnexpectedExit(code);
            }
        });
        try {
            const deadline = Date.now() + 12000;
            while (!started) {
                if (error || this.child !== child || child.exitCode !== null) {
                    if (output.includes('AFTERGLOW_BIND_IN_USE') || child.exitCode === 48)
                        throw new PortInUseError(this.port);
                    this.log(`Falha ao iniciar servidor: ${error?.message || output}\n`);
                    throw Error('O servidor local não iniciou. Consulte o arquivo desktop.log para detalhes.');
                }
                if (Date.now() > deadline)
                    throw Error('Tempo limite ao iniciar o servidor.');
                await delay(50);
            }
            // Only trust health after this particular child has bound its socket.
            const status = await checkServer(origin, { requireAssets });
            if (this.child !== child || child.exitCode !== null)
                throw Error('Servidor encerrou durante a inicialização.');
            this.ready = true;
            return { origin, status };
        }
        catch (e) {
            await this.stop();
            throw e;
        }
    }
    async startAvailable({ lan = false, requireAssets = true, ports = DESKTOP_PORTS, retryDelay = 350, signal } = {}) {
        if (this.child || this.stopping)
            throw Error('Servidor já iniciado.');
        if (!ports.length)
            throw Error('Nenhuma porta configurada.');
        // Try the preferred port again before falling back. Never attach to or
        // terminate an unrelated listener; only our own child can mark readiness.
        for (const port of [ports[0], ...ports]) {
            signal?.throwIfAborted();
            this.port = port;
            try {
                const result = await this.start({ lan, requireAssets });
                if (signal?.aborted) {
                    await this.stop();
                    signal.throwIfAborted();
                }
                return result;
            }
            catch (error) {
                if (!(error instanceof PortInUseError))
                    throw error;
                this.log(`Porta ${port} ocupada; tentando outra opção.\n`);
                if (retryDelay)
                    await delay(retryDelay, undefined, { signal });
            }
        }
        throw Error(`As portas ${ports.join(', ')} estão ocupadas. Feche outras instâncias do jogo ou programas que as utilizem e tente novamente.`);
    }
    async stop() {
        if (this.stopping)
            return this.stopping;
        this.stopping = this.stopChild();
        try {
            await this.stopping;
        }
        finally {
            this.stopping = null;
        }
    }
    async stopChild() {
        const child = this.child;
        this.ready = false;
        if (!child)
            return;
        const closed = new Promise(resolve => child.once('close', resolve));
        child.stdin.end();
        await Promise.race([closed, delay(1800)]);
        if (this.child === child) {
            child.kill();
            await Promise.race([closed, delay(1800)]);
        }
        if (this.child === child)
            throw Error('Não foi possível encerrar o servidor local.');
    }
}
