import { createSocket } from 'node:dgram';
import { randomBytes } from 'node:crypto';
import { networkInterfaces } from 'node:os';
import { lanOrigin } from './server-process.mjs';
export const DISCOVERY_PORT = 3006;
function availableInterfaces() {
    try {
        return networkInterfaces();
    } catch {
        // No broadcast on hosts that restrict adapter enumeration. Manual IP remains available.
        return {};
    }
}
export function localIPv4(interfaces = availableInterfaces()) {
    return new Set(Object.values(interfaces).flat().filter(i => i.family === 'IPv4' || i.family === 4).map(i => i.address));
}
export function broadcastTargets(interfaces = availableInterfaces()) {
    const targets = new Set();
    for (const i of Object.values(interfaces).flat()) {
        if (i.internal || (i.family !== 'IPv4' && i.family !== 4))
            continue;
        try {
            lanOrigin(i.address);
        }
        catch {
            continue;
        }
        const mask = i.netmask?.split('.').map(Number), ip = i.address.split('.').map(Number);
        if (!mask || mask.length !== 4 || mask.some(n => !Number.isInteger(n) || n < 0 || n > 255))
            continue;
        const target = ip.map((n, j) => n | (~mask[j] & 255)).join('.');
        try {
            lanOrigin(target);
        }
        catch {
            continue;
        }
        if (target !== i.address)
            targets.add(target);
        if (targets.size >= 16)
            break;
    }
    return [...targets];
}
export function parseDiscovery(data, source, nonce, local = localIPv4()) {
    if (!Buffer.isBuffer(data) || data.length > 64 || local.has(source))
        return null;
    const match = /^AFTERGLOW_HOST\/1 ([0-9a-f]{24}) ([0-9]{1,5})$/.exec(data.toString('ascii'));
    if (!match || match[1] !== nonce)
        return null;
    try {
        return { address: new URL(lanOrigin(`${source}:${match[2]}`)).host };
    }
    catch {
        return null;
    }
}
// Only a short, explicitly requested broadcast on private IPv4 interfaces.
// No subnet scanning, auto-connect, background polling or trust in advertised URLs.
export async function discoverHosts({ targets = broadcastTargets(), timeout = 1100, signal, port = DISCOVERY_PORT, local = localIPv4() } = {}) {
    if (!targets.length || signal?.aborted)
        return [];
    const nonce = randomBytes(12).toString('hex'), packet = Buffer.from(`AFTERGLOW_DISCOVER/1 ${nonce}`);
    return new Promise((resolve, reject) => {
        const socket = createSocket('udp4'), found = new Map();
        let done = false;
        const finish = error => {
            if (done)
                return;
            done = true;
            clearTimeout(timer);
            signal?.removeEventListener('abort', abort);
            try {
                socket.close();
            }
            catch {
            }
            ;
            error ? reject(error) : resolve([...found.values()].sort((a, b) => a.address.localeCompare(b.address)));
        };
        const abort = () => finish();
        const timer = setTimeout(() => finish(), timeout);
        signal?.addEventListener('abort', abort, { once: true });
        socket.on('error', finish);
        socket.on('message', (data, info) => {
            if (done || info.port !== port)
                return;
            const host = parseDiscovery(data, info.address, nonce, local);
            if (host && found.size < 32)
                found.set(host.address, host);
        });
        socket.bind(0, '0.0.0.0', () => {
            if (done)
                return;
            try {
                socket.setBroadcast(true);
                for (const target of targets)
                    socket.send(packet, port, target, () => {
                    });
            }
            catch (error) {
                finish(error);
            }
        });
    });
}
