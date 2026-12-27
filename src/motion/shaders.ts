import { TAN30 } from "./env.ts";

/* The field: the brand gradient seen through panes cut at 60°. `s` is constant along a
   60° line, so anything made from it leans with the logo. */
export const fieldVertex = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
export const fieldFragment = `#version 300 es
precision highp float;out vec4 o;uniform vec2 R,M;uniform float T,I,D,P;
float h(float n){return fract(sin(n*127.1)*43758.5453);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
vec3 ramp(float t){vec3 a=vec3(1,2,16),b=vec3(3,27,107),c=vec3(5,44,152),d=vec3(10,72,216),e=vec3(17,105,251);vec3 r=mix(a,b,smoothstep(0.,.28,t));r=mix(r,c,smoothstep(.26,.5,t));r=mix(r,d,smoothstep(.48,.76,t));r=mix(r,e,smoothstep(.74,1.,t));return r/255.;}
void main(){vec2 u=gl_FragCoord.xy/R;float a=R.x/R.y;vec2 p=vec2(u.x*a,u.y);
// s is constant along a 60° line, so anything made from s leans with the logo
 float s=p.x-p.y*${TAN30};float w=s+.22*n1(s*1.7+T*.05)+T*.012;
 float q=w*3.1;float f=fract(q);float id=floor(q);
 float pane=(f-.5)*(.6+.8*h(id));float edge=smoothstep(.0,.02,f)*smoothstep(1.,.985,f);
 float t=(u.x*.62+u.y*.62)/1.24;float amp=smoothstep(.08,.62,t);
 t+=pane*.26*amp+.05*sin(T*.25+id*1.7)*amp;
 vec3 c=ramp(clamp(t*I,0.,1.));
// the brand glow stays top right, but fades behind the header; the pointer brings a deeper blue so white text stays readable
 float gd=length((p-vec2(a*1.0,.9)+vec2(pane*.34,0.))*vec2(.8,1.));float hd=1.-.92*smoothstep(1.-150./(R.y/P),1.-70./(R.y/P),u.y);
 c=mix(c,vec3(.36,.62,1.),(1.-smoothstep(.0,.6,gd))*.6*I*hd);c=mix(c,vec3(.894,.922,.961),(1.-smoothstep(.0,.24,gd))*.7*I*hd);
 float pd=length((p-vec2(M.x*a,M.y)+vec2(pane*.4,0.))*vec2(1.,.9));c=mix(c,vec3(.075,.40,.98),(1.-smoothstep(.0,.5,pd))*.6*I);
 c+=(1.-edge)*vec3(.05,.12,.24)*amp*I;
 c*=mix(1.,.45,D);c+=(h(dot(gl_FragCoord.xy,vec2(.071,.113))+fract(T))-.5)/255.*1.6;o=vec4(c,1.);}`;

/* The mark, as strips that all lean the same way. With nothing displaced they are exactly the logo. */
export const markVertex = `#version 300 es
in vec2 c;in vec2 u;in vec2 lo;in vec2 hi;in float sd;
uniform vec2 R,O;uniform float S,A,T,PU,PV,SH,SU,Z;out float L;out float F;
float back(float x){x=clamp(x,0.,1.)-1.;return 1.+2.3*x*x*x+1.3*x*x;}
void main(){float um=(u.x+u.y)*.5;float ord=um/353.58;
 float e=clamp(A*1.75-ord*.6-sd*.15,0.,1.);float k=back(e);float far=1.-k;
 float x0=mix(u.x,u.y,c.x);float ym=(lo.x+hi.x)*.5;
 float y=mix(mix(lo.x,lo.y,c.x),mix(hi.x,hi.y,c.x),c.y);
 y=ym+(y-ym)*(1.+far*3.2*sd);float lean=${TAN30}*k;
 float x=um+(x0-um)*mix(.12,1.,clamp(e*1.6-.6,0.,1.))+ym*${TAN30}+(y-ym)*lean;
// the strip arrives from far down its own line
 vec2 ax=vec2(.5,.866);vec2 pos=vec2(x,y)-ax*far*(190.+520.*sd);
 float d=um-PU;float near=exp(-d*d/1500.);
 float sl=PV*near*46.*(.55+.9*sd);float dist=abs(um-SU);
 sl+=34.*exp(-SH*2.6)*exp(-dist*.006)*sin(dist*.07-SH*15.)*step(SH,3.)*(1.-Z);
 pos+=ax*sl;L=exp(-pow((um-(mod(T*70.,900.)-160.)),2.)/900.)*.5+near*min(abs(PV)*1.6,.85)+min(abs(sl)*.02,.5);L*=1.-Z;F=clamp(e*2.2,0.,1.);
 vec2 px=O+(pos-vec2(75.49,86.05))*S;gl_Position=vec4(px/R*2.-1.,0.,1.);}`;
export const markFragment = `#version 300 es
precision highp float;in float L,F;out vec4 o;void main(){vec3 w=vec3(.9608);o=vec4(mix(w,vec3(.204,.616,1.),clamp(L,0.,1.))*F,F);}`;
