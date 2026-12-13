export class PhaseCues {
 constructor(){this.reset();}
 reset(){this.lowest=4;this.started=false;this.finished=false;}
 next(kind,value){if(kind==='prepare'&&!this.started&&!this.finished){const n=Math.min(3,Math.max(1,Math.ceil(value-1e-8)));if(n<this.lowest){this.lowest=n;return ['','count-one','count-two','count-three'][n];}}if(kind==='go'&&!this.started&&!this.finished){this.started=true;return 'count-go';}if(kind==='end'&&!this.finished){this.finished=true;return value==='VITÓRIA'?'result-win':value==='EMPATE'?'result-tie':'result-loss';}return null;}
}
export function outcomeFor(winners,id){return !winners.includes(id)?'DERROTA':winners.length>1?'EMPATE':'VITÓRIA';}
export function cuePriority(key){return key.startsWith('result-')?4:key.startsWith('count-')||key.startsWith('confirm-kill')?3:key.startsWith('confirm-')?2:0;}
export function streakPitch(multi=1,streak=1){return 1+Math.min(.14,Math.max(0,multi-1)*.032+Math.max(0,streak-1)*.009);}
export function uiCue(name){if(typeof document!=='undefined')document.dispatchEvent(new CustomEvent('afterglow:ui-sound',{detail:name}));}

// Streak is supplied by confirmed local/server combat, never predicted.
export function killCue(streak){return `confirm-kill-${Math.min(5,Math.max(1,Math.floor(Number(streak)||1)))}`;}
