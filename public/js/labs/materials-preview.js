import { surfaceKinds, surfaceProfiles, estimateSurfaceBytes } from '../engine/surface-library.js';
import { renderSurface } from '../engine/surface-art.js';
const labels = { plaster: 'Reboco', redbrick: 'Tijolo vermelho', red: 'Metal vermelho', blue: 'Metal azul', concrete: 'Concreto', metal: 'Aço industrial', crate: 'Madeira de caixa', crateLow: 'Caixa baixa', crateTall: 'Caixa alta', floor: 'Piso de concreto', deck: 'Piso metálico', sandstone: 'Arenito', brick: 'Tijolo escuro', wood: 'Madeira', stone: 'Pedra clara', orange: 'Metal âmbar', green: 'Painel militar', snow: 'Neve', sand: 'Areia', asphalt: 'Asfalto' };
const gallery = document.getElementById('gallery'), select = document.getElementById('quality'), summary = document.getElementById('summary');
let generation = 0;
async function refresh() {
    const id = ++generation, p = surfaceProfiles[select.value];
    gallery.replaceChildren();
    let total = 0;
    summary.textContent = 'Gerando…';
    for (const kind of surfaceKinds) {
        if (id !== generation)
            return;
        const { spec, color, height, roughness } = renderSurface(kind, p), tile = document.createElement('article'), title = document.createElement('h2'), info = document.createElement('p'), maps = document.createElement('div');
        tile.className = 'tile';
        maps.className = 'maps';
        title.textContent = labels[kind];
        tile.append(title, color);
        color.setAttribute('aria-label', 'Cor: ' + labels[kind]);
        for (const [name, c] of [['Altura', height], ['Rugosidade', roughness]])
            if (c) {
                const box = document.createElement('div'), caption = document.createElement('small');
                caption.textContent = name;
                c.setAttribute('aria-label', name + ': ' + labels[kind]);
                box.append(caption, c);
                maps.append(box);
            }
        tile.append(maps);
        info.textContent = `${spec.width} × ${spec.height} · Metal ${spec.metalness.toFixed(2)} · Rugosidade ${spec.roughness.toFixed(2)}`;
        tile.append(info);
        gallery.append(tile);
        total += estimateSurfaceBytes(spec);
        await new Promise(requestAnimationFrame);
    }
    if (id === generation)
        summary.textContent = `${surfaceKinds.length} superfícies · ${(total / 1048576).toFixed(2)} MiB estimados se todas fossem carregadas na GPU com mipmaps. Uma arena utiliza apenas um subconjunto.`;
}
select.addEventListener('change', refresh);
refresh();
