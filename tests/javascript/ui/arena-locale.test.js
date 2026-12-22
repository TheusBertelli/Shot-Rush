import test from 'node:test';
import assert from 'node:assert/strict';
import { translate } from '../../../public/js/ui/strings.js';
import { trackTime, trackVisible, updateCombat, newCombat } from '../../../public/js/entities/ai-combat.js';
import { WEAPONS } from '../../../public/js/weapons/config.js';

test('Localized round events, HUD and language fallback', () => {
    assert.equal(translate('ENTRAR NA ARENA', 'es'), 'ENTRAR EN LA ARENA');
    assert.equal(translate('VITÓRIA', 'en'), 'VICTORY');
    assert.equal(translate('RENASCENDO EM 2 S...', 'en'), 'RESPAWNING IN 2 S...');
    assert.equal(translate('MORTES', 'pt-BR'), 'MORTES');
    assert.equal(translate('PROTEÇÃO DE RESPAWN · 4s · CESSA AO ATACAR', 'es'),
        'PROTECCIÓN AL REAPARECER · 4s · TERMINA AL ATACAR');
    for (const w of WEAPONS) for (const lang of ['en','es'])
        assert.notEqual(translate(w.description, lang), w.description);
});

test('Visible motion estimate expires, rejects teleports and resets across targets', () => {
    const b = { observed:{x:0,z:0}, trackAge:.1 };
    trackVisible(b,{x:.5,z:0},true);
    assert.equal(b.trackX,5);
    assert.equal(trackTime(.25,.19,'rifle'),0);
    for (const [same,x] of [[false,.5],[true,10]]) {
        b.trackAge = .1;
        trackVisible(b,{x,z:0},same);
        assert.equal(b.trackX,0);
    }
    const c = newCombat();
    updateCombat(c,WEAPONS[0],'adaptive',{settle:0,error:.01},.033,true,true,()=>.95,32);
    assert.equal(c.remaining,2);
});

test('streak titles and accumulated assists translate independently', () => {
    assert.equal(translate('10 ABATES', 'en').toLowerCase(), '10 kills');
    assert.equal(translate('12 ABATES', 'es').toLowerCase(), '12 bajas');
    assert.equal(translate('ASSISTÊNCIA · +50 PTS', 'en').toLowerCase(), 'assist · +50 pts');
    assert.equal(translate('2 ASSISTÊNCIAS · +100 PTS', 'es').toLowerCase(), '2 asistencias · +100 pts');
});
