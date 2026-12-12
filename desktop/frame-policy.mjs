// VSync preference is intentionally owned by the native process, not LAN pages.
export function framePolicy(raw){return raw?.unlocked===true?{unlocked:true}:{unlocked:false};}
export function frameSwitches(policy){return policy.unlocked?['disable-frame-rate-limit','disable-gpu-vsync']:[];}
export function summarizeDesktopMetrics(metrics){const memory=metrics.map(m=>m.memory?.workingSetSize).filter(v=>Number.isFinite(v)&&v>=0);return {electronWorkingSetKiB:memory.length?memory.reduce((a,b)=>a+b,0):null,measuredProcesses:memory.length};}
