// Exact critically damped recoil response, independent of render frame rate.
export function stepRecoil(state,dt){const omega=24,t=Math.max(0,dt),c=state.velocity+omega*state.offset,e=Math.exp(-omega*t);state.offset=(state.offset+c*t)*e;state.velocity=(state.velocity-omega*c*t)*e;return state.offset;}
export function kickRecoil(state){state.velocity=Math.min(2.2,state.velocity+1.35);}
