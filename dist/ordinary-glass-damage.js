// The opening reveals the existing parallax room. The remaining sheet carries
// irregular fracture seams, secondary cracks and a thin polished cut edge.
export const ordinaryGlassDamageGLSL=`
 float missing=0.;
 if(broken>.5 && boarded<.5 && win>.0){
  vec2 impact=vec2(.19,.23)+fract(decay*vec2(47.13,29.71))*vec2(.62,.57);
  // Fractures terminate at the sash. Vary the missing corner between panes.
  vec2 glazedPanel=panel;
  if(vFacadeStyle.x>=2.5)glazedPanel=fract(panel*2.);
  else if(vFacadeStyle.x>=1.5)glazedPanel=fract(panel*vec2(3.,2.));
  else if(vFacadeStyle.x>=.5)glazedPanel.y=fract(panel.y*2.);
  vec2 paneID=floor(panel*(vFacadeStyle.x>=2.5?vec2(2.):vFacadeStyle.x>=1.5?vec2(3.,2.):vec2(1.,2.)));
  float variation=fract(decay*13.71+dot(paneID,vec2(.39,.67)));
  impact=mix(impact,1.-impact,step(.48,variation));
  vec2 piece=glazedPanel-impact;
  piece.x*=mix(.78,1.26,fract(decay*37.));
  piece.y+=piece.x*(variation-.5)*.82;
  piece.x+=.16*max(0.,piece.y-.13)-.22*max(0.,-piece.y-.08);
  // Angular edges meet at different radii; displaced corners leave long
  // splinters attached to the frame rather than a regular punched opening.
  float span=mix(.14,.44,fract(decay*19.3));
  float leftCut=dot(piece,vec2(-.91,.41));
  float rightCut=dot(piece,vec2(.73,.68));
  float bottomCut=dot(piece,vec2(.18,-.98));
  float boundary=max(max(leftCut-span*.81,rightCut-span),bottomCut-span*.71);
  boundary=max(boundary,dot(piece,vec2(-.24,.97))-span*.82);
  boundary+=.16*abs(piece.x+.28*piece.y);
  float aaEdge=clamp(max(panelAA.x,panelAA.y),.001,.30);
  missing=(1.-smoothstep(-aaEdge,aaEdge,boundary))*step(.39,variation)*(1.-sash);
  float detail=1.-smoothstep(.018,.11,aaEdge);
  float rim=1.-smoothstep(.002,.006+aaEdge,abs(boundary));
  float seam=min(abs(leftCut-rightCut),min(abs(leftCut-bottomCut),abs(rightCut-bottomCut)));
  float secondary=abs(boundary-span*(.49+.24*seed)+piece.x*.19);
  float fork=abs(piece.x*.65+piece.y*.77-.13-.24*max(0.,piece.x-.11));
  fork+=max(0.,abs(piece.x-.17)-.14);
  float crack=(1.-smoothstep(.001,.004+aaEdge,min(min(seam,secondary),fork)))*(1.-sash);
  rim*=step(.39,variation)*(1.-sash);
  float shardLight=.78+.22*step(rightCut,leftCut)+.15*step(max(rightCut,leftCut),bottomCut);
  diffuseColor.rgb*=mix(1.,shardLight,win*detail);
  diffuseColor.rgb=mix(diffuseColor.rgb,pane*.73,missing*win);
  // Retain irregular warm/cool edge catches instead of white crack outlines.
  vec3 cutColor=mix(vec3(.073,.114,.125),vec3(.21,.157,.098),seed);
  diffuseColor.rgb+=cutColor*(rim*.95+crack*(1.-missing)*(.32+.36*variation))*win*detail;
 }
`;
