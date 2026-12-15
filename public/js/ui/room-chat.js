export class RoomChat {
    constructor(send, onMessage = () => {
    }) {
        this.send = send;
        this.onMessage = onMessage;
        this.room = null;
        this.messages = new Map();
        this.active = false;
        this.timer = 0;
        this.hud = document.getElementById('match-chat');
        this.form = document.getElementById('match-chat-form');
        this.hint = document.getElementById('chat-hint');
        this.input = document.getElementById('match-chat-input');
        this.logs = ['lobby-chat-log', 'match-chat-log'].map(id => document.getElementById(id));
        for (const name of ['lobby', 'match']) {
            const form = document.getElementById(`${name}-chat-form`), field = document.getElementById(`${name}-chat-input`);
            form.addEventListener('submit', e => {
                e.preventDefault();
                const text = field.value.trim();
                if (!text) {
                    if (name === 'match')
                        this.close();
                    return;
                }
                if (this.send('chat.send', { text })) {
                    field.value = '';
                    this.status('');
                    if (name === 'match')
                        this.close();
                }
                else
                    this.status('Sem conexão. Tente novamente.');
            });
        }
        this.input.addEventListener('input', () => this.activity());
    }
    setRoom(id) {
        if (this.room === id)
            return;
        this.room = id;
        this.messages.clear();
        for (const k of ['lobby', 'match'])
            document.getElementById(`${k}-chat-input`).value = '';
        for (const log of this.logs)
            log.replaceChildren();
        this.close(true);
        this.status('');
    }
    status(msg) {
        for (const k of ['lobby', 'match'])
            document.getElementById(`${k}-chat-status`).textContent = msg;
    }
    receive(packet, live = false) {
        if (packet.roomId !== this.room)
            return;
        const entries = live ? [packet.message] : packet.messages;
        if (!Array.isArray(entries))
            return;
        for (const entry of entries) {
            if (entry && Number.isInteger(entry.id) && typeof entry.text === 'string') {
                const fresh = !this.messages.has(entry.id);
                this.messages.set(entry.id, entry);
                if (live && fresh)
                    this.onMessage(entry);
            }
        }
        const sorted = [...this.messages.values()].sort((a, b) => a.id - b.id).slice(-60);
        this.messages = new Map(sorted.map(m => [m.id, m]));
        for (const log of this.logs) {
            const atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 35;
            const existing = new Set([...log.children].map(n => Number(n.dataset.id)));
            for (const child of [...log.children])
                if (!this.messages.has(Number(child.dataset.id)))
                    child.remove();
            for (const m of sorted) {
                if (existing.has(m.id))
                    continue;
                const row = document.createElement('div');
                row.className = 'chat-msg';
                row.dataset.id = m.id;
                const time = document.createElement('time');
                time.textContent = new Date(m.time).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                const nick = document.createElement('b');
                nick.textContent = m.nick + ':';
                row.append(time, nick, document.createTextNode(m.text));
                const next = [...log.children].find(n => Number(n.dataset.id) > m.id);
                log.insertBefore(row, next || null);
            }
            if (atBottom || log === this.logs[1])
                log.scrollTop = log.scrollHeight;
        }
        if (live && !this.active) {
            this.hud.hidden = false;
            this.logs[1].scrollTop = this.logs[1].scrollHeight;
            this.activity(6000);
        }
    }
    activity(ms = 15000) {
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.close(true), ms);
    }
    open() {
        if (!this.room)
            return;
        this.active = true;
        this.hud.hidden = false;
        this.hud.classList.add('expanded');
        this.form.hidden = false;
        this.hint.hidden = true;
        this.input.focus({ preventScroll: true });
        this.logs[1].scrollTop = this.logs[1].scrollHeight;
        this.activity();
    }
    close(hide = false) {
        const was = this.active;
        this.active = false;
        this.hud.classList.remove('expanded');
        this.form.hidden = true;
        this.hint.hidden = false;
        if (document.activeElement === this.input)
            this.input.blur();
        clearTimeout(this.timer);
        if (hide)
            this.hud.hidden = true;
        else {
            this.hud.hidden = false;
            this.logs[1].scrollTop = this.logs[1].scrollHeight;
            this.activity(6000);
        }
        if (was)
            this.onClose?.();
    }
}
