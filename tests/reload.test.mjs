import assert from 'node:assert/strict';import {advanceReload} from '../dist/reload.js';
for(const dt of[1/30,1/60,1/144,.043]){let remaining=1.5;for(let n=0;n<300;n++)remaining=advanceReload(remaining,dt);assert.equal(remaining,0);assert.equal(Boolean(remaining),false);}
assert.equal(advanceReload(.01,.05),0);assert.equal(advanceReload(1,0),1);console.log('PASS reload completes at zero across frame rates and overshoot');
