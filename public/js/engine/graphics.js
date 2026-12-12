import {normalizeSettings} from '../ui/settings.js';
export const surfaceProfiles={low:{aniso:2,bump:0},medium:{aniso:4,bump:0},high:{aniso:8,bump:.75},ultra:{aniso:12,bump:1}};
export function graphicsOptions(raw){const s=normalizeSettings(raw);return {scale:s.renderScale/100,shadow:{off:0,low:512,medium:1024,high:2048}[s.shadows],...surfaceProfiles[s.surfaceDetail],antialias:s.antialias,adaptive:s.adaptiveResolution};}
