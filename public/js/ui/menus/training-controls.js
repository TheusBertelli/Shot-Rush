import { EXERCISES, trainingStats, exerciseConfig } from '../../entities/training-session.js';

const $ = id => document.getElementById(id);

export const trainingFields = { exercise: 'training-exercise', movement: 'training-movement', count: 'training-count', speed: 'training-speed', vest: 'training-armor', weapon: 'training-weapon', infinite: 'training-infinite', refill: 'training-refill', hostile: 'training-hostile' };

export function trainingHudText(arsenal, targets) {
    const m = trainingStats(arsenal, targets.time);
    return `${EXERCISES[targets.config.exercise].toUpperCase()} · ${m.kills} ALVOS · ${m.accuracy}% · ${m.seconds}s`;
}

export function readTraining(targets) {
    const o = {};
    for (const [k, id] of Object.entries(trainingFields)) {
        const el = $(id);
        o[k] = el.type === 'checkbox' ? el.checked : ['count', 'speed', 'vest', 'weapon'].includes(k) ? Number(el.value) : el.value;
    }
    return exerciseConfig(o, targets.pool.length);
}

export function describeTraining() {
    const ex = $('training-exercise').value, single = ['flick', 'reaction', 'recoil'].includes(ex);
    $('training-count').disabled = single;
    $('training-movement').disabled = single;
    $('training-speed').disabled = single || ($('training-movement').value === 'static' && ex !== 'tracking');
    $('training-hostile').disabled = ex !== 'free';
    $('training-description').textContent = ({ free: 'Alvos livres. Se habilitado, alvos atingidos podem revidar após uma pausa.', tracking: 'Acompanhe alvos laterais ou evasivos dentro dos trajetos seguros.', flick: 'Um alvo por vez; a posição alterna após uma eliminação. Procure o próximo alvo pela arena.', reaction: 'O alvo aparece após um intervalo variável. O tempo inclui a localização do alvo na arena.', recoil: 'Um alvo fixo para praticar sequências de disparos com o equipamento virtual.' })[ex];
}
