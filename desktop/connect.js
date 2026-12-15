const form = document.querySelector('form'), error = document.querySelector('#error'), address = document.querySelector('#address');
let busy = false, scanning = false;
const hosts = document.querySelector("#hosts"), discover = document.querySelector("#discover");
const setBusy = value => document.querySelectorAll("button,input").forEach(e => e.disabled = value);
async function choose(mode, value = '') {
    if (busy || scanning)
        return;
    busy = true;
    setBusy(true);
    error.textContent = 'Preparando conexão…';
    try {
        const result = await window.afterglowConnect.choose(mode, value);
        if (!result.ok)
            error.textContent = result.error || 'Operação cancelada.';
    }
    catch {
        error.textContent = 'Não foi possível iniciar a conexão.';
    }
    finally {
        busy = false;
        setBusy(false);
    }
}
form.addEventListener('submit', e => {
    e.preventDefault();
    choose('remote', address.value);
});
for (const b of document.querySelectorAll('[data-mode]'))
    b.addEventListener('click', () => choose(b.dataset.mode));
document.querySelector('#cancel').addEventListener('click', () => window.afterglowConnect.cancel());
document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !busy)
        window.afterglowConnect.cancel();
});
discover.addEventListener('click', async () => {
    if (busy || scanning)
        return;
    scanning = true;
    setBusy(true);
    document.querySelector('#cancel').disabled = false;
    hosts.textContent = 'Buscando anfitriões na rede local…';
    error.textContent = '';
    try {
        const result = await window.afterglowConnect.discover();
        hosts.replaceChildren();
        if (!result.ok) {
            hosts.textContent = result.error;
            return;
        }
        if (!result.hosts.length) {
            hosts.textContent = 'Nenhum anfitrião encontrado. Tente novamente ou informe o IP.';
            return;
        }
        for (const host of result.hosts) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'host-result';
            const label = document.createElement('strong');
            label.textContent = host.address;
            const action = document.createElement('span');
            action.textContent = 'CONECTAR';
            button.append(label, action);
            button.addEventListener('click', () => {
                address.value = host.address;
                choose('remote', host.address);
            });
            hosts.append(button);
        }
    }
    catch {
        hosts.textContent = 'Busca indisponível. Use a conexão manual por IP.';
    }
    finally {
        scanning = false;
        setBusy(false);
    }
});
