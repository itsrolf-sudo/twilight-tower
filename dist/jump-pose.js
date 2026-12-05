const smooth=(x)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function jumpPose(time,vertical,clearance){const rise=smooth(vertical/5),tuck=smooth(time/.16)*(1-smooth((time-.45)/.4)),prepare=vertical<0?1-smooth((clearance-.15)/1.5):0;return {tuck:tuck*(1-prepare),rise,prepare};}
export function landingCompression(time,strength){const duration=.42+.24*strength,peak=.09+.04*strength;return time<0||time>=duration?0:strength*(time<peak?smooth(time/peak):1-smooth((time-peak)/(duration-peak)));}
