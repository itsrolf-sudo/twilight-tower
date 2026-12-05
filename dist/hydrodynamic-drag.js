// Closed-form linear + quadratic drag, integrated without sign reversal.
export function hydrodynamicDrag(speed,dt,throttle){
 const t=Math.max(0,Math.min(dt,.1)),linear=throttle?.14:.55,quadratic=throttle?0:.006;
 const decay=Math.exp(-linear*t);
 return speed*decay/(1+(quadratic/linear)*Math.abs(speed)*(1-decay));
}
