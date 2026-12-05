// Lightweight ram-air flight model. Integrated with the same <=1/120s steps as traversal.
export function createFlight(){return {heading:null,turnRate:0,bank:0,bankRate:0,pitch:0,airspeed:4,brake:0,brakeTime:0,bodyRoll:0,bodyRollRate:0,bodyPitch:0,bodyPitchRate:0,sink:5.1,opening:0,windX:0,windZ:0};}
export function stepFlight(f,h,keys,time,inflation,initialHeading){
 if(f.heading===null)f.heading=initialHeading;const openness=inflation*inflation*(3-2*inflation),turn=(keys.a?1:0)-(keys.d?1:0),brake=keys.s?1:0;
 f.brake+=(brake-f.brake)*(1-Math.exp(-h*3.8));f.brakeTime=brake?f.brakeTime+h:Math.max(0,f.brakeTime-h*3);
 const bankTarget=turn*.48*openness*(1-.25*f.brake);f.bankRate+=((bankTarget-f.bank)*15-f.bankRate*6.2)*h;f.bank+=f.bankRate*h;
 const speedTarget=(8.6+(keys.w?2.1:0)-f.brake*3.3)*(.45+.55*openness);f.airspeed+=(speedTarget-f.airspeed)*(1-Math.exp(-h*.8));
 const rateTarget=9.81*Math.tan(f.bank)/Math.max(4.5,f.airspeed);f.turnRate+=(rateTarget-f.turnRate)*(1-Math.exp(-h*2.5));f.heading+=f.turnRate*h;
 const flare=f.brake*Math.max(0,1-f.brakeTime/2.2)*openness;
 f.sink=5.1+(keys.w?.5:0)+Math.abs(f.bank)*2.8-.6*f.brake-1.8*flare;
 f.pitch+=((.035+(keys.w?.045:0)-f.brake*.10)-f.pitch)*(1-Math.exp(-h*2.8));
 // Damped pendulum motion follows turning acceleration and opening load rather than a looping sway.
 const rollTarget=f.bank*.65+f.bankRate*.16;f.bodyRollRate+=((rollTarget-f.bodyRoll)*9-f.bodyRollRate*2.8)*h;f.bodyRoll+=f.bodyRollRate*h;
 const pitchTarget=f.pitch*.65+Math.sin(Math.PI*inflation)*.20;f.bodyPitchRate+=((pitchTarget-f.bodyPitch)*10-f.bodyPitchRate*3.1)*h;f.bodyPitch+=f.bodyPitchRate*h;
 f.opening=openness;f.windX=.65*Math.sin(time*.11)+.23*Math.sin(time*.37);f.windZ=.45*Math.cos(time*.09);
 return f;
}
