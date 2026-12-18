// Procedural embroidery, environment lighting and garment deformation.
window.AtelierSilk = (()=>{
 const T=THREE;
 function embroidery(){
   const c=document.createElement('canvas');c.width=768;c.height=768;
   const g=c.getContext('2d'); g.scale(3,3);g.strokeStyle='#fff';g.fillStyle='#fff';g.lineCap='round';
   const draw=(d,w,a=1,fill=false)=>{g.globalAlpha=a;g.lineWidth=w;const p=new Path2D(d);if(fill)g.fill(p);g.stroke(p)};
   function flower(x,y,scale,angle){
     g.save();g.translate(x,y);g.scale(scale,scale);g.rotate(angle);
     for(let i=0;i<6;i++){
       draw('M0 -5C-6 -11 -20 -28 -8 -35Q0 -44 8 -35C20 -28 6 -11 0 -5Z',2.5,.95);
       draw('M0 -6Q-18 -32 0 -34Q18 -32 0 -6Z',1,.64,true);
       for(let j=-1;j<=1;j++)draw(`M0 -5 Q${j*7} -16 ${j*6} -27`,1.2,.88);
       g.rotate(Math.PI/3);
     }
     g.globalAlpha=.96;g.beginPath();g.arc(0,0,6.5,0,Math.PI*2);g.fill();g.restore();
   }
   function leaf(x,y,a,s){
     g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);
     draw('M0 0 Q-29 -18 -3 -42 Q16 -10 0 0Z',2,.93,true);
     g.globalCompositeOperation='destination-out';draw('M-1 -3 Q-9 -16 -4 -32',1.6,.78);g.restore();
   }
   for(let i=-256;i<=256;i+=256){
     g.save();g.translate(i,0);
     for(let k=0;k<2;k++){
       g.save();g.translate(128,k?236:21);if(k)g.scale(1,-1);
       draw('M-128 26 Q-64 -27 0 26 Q64 -27 128 26',4);
       draw('M-128 34 Q-64 -19 0 34 Q64 -19 128 34',2);
       for(let j=-128;j<128;j+=8){const x=j+128,t=(x%128)/128,y=23-106*t*(1-t);draw(`M${j} ${y} q3 -13 8 0`,1.8,.95)}
       g.restore();
     }
     draw('M-5 128 C35 179 45 67 91 65S173 186 217 130Q242 96 261 135',3.6);
     draw('M0 44C61 35 46 115 116 113 C174 111 192 46 246 54C273 59 255 89 243 78 Q230 68 243 63',3.2,.93);
     draw('M-6 156 C49 105 76 219 127 189 S184 104 224 149 Q256 198 222 195 Q200 195 213 177',3.2);
     draw('M60 132 Q53 173 86 177 C130 181 113 131 93 142 Q83 148 97 156',2.5);
     for(const f of [[51,104,-1.6,.8],[63,91,-.4,.85],[95,112,-.4,.58],[126,180,.7,.74],[134,180,2.35,.76],[177,90,-2.35,.84],[232,153,.73,.65],[46,158,-3,.66],[5,130,.4,.55],[134,82,.56,.62],[180,168,2.6,.65]])leaf(...f);
     flower(123,105,1.11,.23);flower(41,146,.65,.2);flower(210,88,.72,.68);flower(63,45,.48,.1);flower(193,202,.43,.1);
     for(let j=0;j<2;j++)for(let i=0;i<10;i++){g.beginPath();g.arc(i*25.6, j?202:51,2,0,Math.PI*2);g.fill()}
     g.restore();
   }
   const texture=new T.CanvasTexture(c);texture.wrapS=T.RepeatWrapping;texture.anisotropy=4;return texture;
 }
 const vertex=`
   attribute vec3 rest;
   attribute vec4 features;
   #ifndef HOSE
     attribute vec4 dermis;
     varying vec4 tissue;
   #endif
   #ifdef HOSE
     attribute float stretch, lift;
     attribute vec2 uv1;
     attribute vec3 weft;
   #endif
   varying vec3 vRest, vN, vWorld, vNormal;
   varying vec4 anatomy;
   varying vec2 vTex;
   varying float vHemBias;
   #ifdef HOSE
     varying float strain, air;
     varying vec3 vWeft;
     varying vec2 vKnit;
   #endif
   void main(){
     #ifndef HOSE
       tissue=dermis;
     #endif
     vRest=rest; vTex=uv; vNormal=normal; vN=normalMatrix*normal;
     // The skin is welded at the back. Interpolating the angle itself across
     // the 1 -> 0 wrap would create a narrow phantom cuff on the bare thigh.
     float theta=(uv.x-.5)*6.2831853;
     vHemBias=.72*cos(theta)+.32*sin(theta);
     vWorld=position;anatomy=features;
     #ifdef HOSE
       strain=stretch;air=lift;vWeft=normalMatrix*weft;vKnit=uv1;
     #endif
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`;
 const fragment=`
   varying vec4 anatomy;
   varying float vHemBias;
   varying vec3 vRest, vN, vWorld, vNormal;
   varying vec2 vTex;
   #ifdef HOSE
     varying float strain, air;
     varying vec3 vWeft;
     varying vec2 vKnit;
   #endif
   uniform vec3 skin, tint, nail, partnerA,partnerK,partnerH;
   uniform float hem, gloss, density, style, detail, extent, bustSize;
   uniform vec4 eyeC, eyeLid;
   uniform vec3 grip, gripNormal, pull;
   uniform sampler2D lace;
   #ifdef HOSE
     uniform vec4 charts[28], cuts[28];
     uniform int holeCount;
   #endif
   float sat(float x){return clamp(x,0.,1.);}
   float sq(float x){return x*x;}
   float g(float x,float a,float w){return exp(-sq((x-a)/w));}
   float hash(vec2 p){vec3 v=fract(p.xyx*.1031); v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
   float noise(vec2 p){
     vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
     return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
   }
   float line(float x,float w){float aa=max(fwidth(x)*.57,.002);return 1.-smoothstep(w-aa,w+aa,abs(x));}
   // Analytically integrate a repeating yarn over the pixel footprint.
   // A distant diamond resolves to its real coverage, not to a solid block.
   float integral(float x,float width){return floor(x)*width+min(fract(x),width);}
   float thread(float x,float w){
     float fw=clamp(fwidth(x),.005,4.);
     float t=fract(x)+w;
     return sat((integral(t+.5*fw,2.*w)-integral(t-.5*fw,2.*w))/fw);
   }
   #ifdef HOSE
   // Interlocking pairs of loops. Fade the fine crossings before the coarser
   // rows, so the stocking stays sheer rather than aliasing into a screen.
   float weave(vec2 st){
     vec2 fw=fwidth(st);
     float vis=1.-smoothstep(.24,.57,max(fw.x,fw.y));
     float rows=1.-smoothstep(.31,.72,fw.y);
     vec2 a=6.283185*st;
     float lint=noise(st*1.77)-.5;
     float turn=cos(a.y+.24*sin(a.x)+.41*lint);
     float loop=exp(-sq((cos(a.x)-.93*turn)/.48));
     return vis*(loop-.32+.33*lint)+rows*(.112*cos(a.y)+.084*cos(a.y*2.));
   }
   // Fraction of a pixel covered by one fine strand, including when it is
   // thinner than the pixel. No fwidth calls inside the divergent cut loop.
   float strand(float d,float radius,float px){
     float w=radius+.6*px;
     return (1.-smoothstep(abs(radius-.6*px),w,abs(d)))*min(1.,radius/(.6*px));
   }
   // Return surviving knit, density lost to ladders, rolled lip and bridges.
   vec4 damage(vec2 uv,out vec2 tension,out float shadow){
     tension=vec2(0.);shadow=0.;
     vec2 footprint=max(fwidth(uv),vec2(.00001));
     float intact=1.,remaining=1.,ladder=0.,lip=0.,closest=1.;
     for(int i=0;i<28;i++){
       if(i>=holeCount)break;
       vec4 chart=charts[i],cut=cuts[i];
       vec2 p=uv-chart.xy;
       p.x-=floor(p.x+.5); // shortest distance across the welded rear seam
       p*=chart.zw;
       if(abs(p.x)>1.8*cut.x+.4||abs(p.y)>7.6*cut.y+.2)continue;
       vec2 pixel=footprint*chart.zw;
       float seed=hash(chart.xy*vec2(123.7,1.91));
       vec2 q=p/cut.xy;
       q.x-=cut.z*clamp(q.y,-1.,1.)+.086*sin(2.68*clamp(q.y,-1.,1.)+seed*27.);
       float side=sign(q.y);
       if(style!=3.&&abs(q.y)>.42){
         // Each dropped wale has its own stopping point. The central ones
         // travel furthest; the tips continue running after the cloth snaps.
         float reach=mix(3.85,6.52,fract(seed*26.7+.26*side));
         float t=max(0.,abs(q.y)-.71)/reach;
         float column=q.x+.062*sin(5.*t+31.*seed)*t;
         float id=column*cut.x*8.1;
         float stop=noise(vec2(floor(id+.5),seed*42.+side));
         float end=1.-abs(column)*1.07+.24*(stop-.5);
         float fade=smoothstep(-.04,.16,end-t)*(1.-smoothstep(.12,1.,t));
         fade*=smoothstep(.45,.98,abs(q.y))*(1.-smoothstep(cut.w-.17,cut.w+.02,t));
         float loops=noise(vec2(id*1.4,p.y*11.5));
         float twist=.4*sin(p.y*32.)+.67*(noise(vec2(id*1.2,p.y*5.))-.5);
         float rib=cos(6.283185*id+twist)*(1.-smoothstep(.026,.088,pixel.x));
         float loss=.49-.152*rib+.17*(stop-.5)+.26*(loops-.5);
         ladder=max(ladder,fade*loss);
       }
       if(abs(q.y)>1.39)continue;
       // Low-frequency, asymmetric tension around the opening, with just
       // one stitch's worth of irregularity at the rim (not a noisy fringe).
       q.y+=q.x*(seed-.5)*.19;
       vec2 a=abs(q);
       float rad=length(q);
       float border=rad-.112*min(a.x,a.y)-1.;
       border+=.24*(noise(q*1.92+seed*74.)-.5)+.073*(noise(q*4.7+seed*17.)-.5);
       vec2 grad=a/max(rad,.001)/cut.xy;
       float scale=1./max(.001,length(grad));
       float px=clamp(dot(grad,pixel)*scale,.006,.33);
       float sd=border*scale+.043*(noise(p*vec2(10.,13.)+seed*23.)-.5);
       float aa=.71*px+.016;
       float keep=smoothstep(-aa,aa,sd);
       float bridge=0.;
       if(style!=3.){
         float stitch=noise(p*10.+seed);
         float rim=strand(sd-.018,.012+.017*stitch,px+.012);
         lip=max(lip,rim*(.38+.62*stitch));
         // Compressed loops turn around the sides of the hole. Contact
         // darkening falls on the inside and vanishes on a lifted fold.
         tension+=q*g(sd,0.,.37);
         // For merged openings only the exterior edge casts a shadow.
         if(sd<closest){
           closest=sd;
           float facing=.52+.24*q.y-.19*q.x;
           shadow=g(sd,-.024,.099)*(.055+.094*facing);
         }
         if(keep<1.){
           // A few intact courses, still anchored at both sides of the hole.
           float sag=1.-sq(q.x);
           float y=p.y*(seed>.5?1.:-1.)+.068*p.x*(seed-.5)+.012*sin(p.x*2.1+seed*38.);
           float bottom=y+cut.y*(.63+.12*fract(seed*11.))+.068*sag;
           float top=y-cut.y*(.70+.13*fract(seed*8.))-.044*sag;
           float dy=clamp(pixel.y+.067*pixel.x,.008,.33)+.015;
           float fuzz=.83+.27*stitch;
           bridge=.49*strand(bottom,.019*fuzz,dy)+.41*strand(bottom+.114*cut.y+.025*p.x,.016*fuzz,dy);
           bridge+=.54*strand(top,.018*fuzz,dy);
           if(fract(seed*9.)>.54)bridge+=.37*strand(bottom+.193*cut.y-.017*p.x,.013*fuzz,dy);
         }
       }
       intact=min(intact,keep);
       remaining=min(remaining,mix(bridge,1.,keep));
     }
     return vec4(intact,ladder,lip,remaining-intact);
   }
   #endif
   #ifndef HOSE
   uniform sampler2D complexion,skinGrain;
   uniform float pigmentReady,grainReady,blink;
   varying vec4 tissue;
   // Two rotated samples and a third oblique projection keep fine texture
   // continuous on the sides of a limb and around small joints.
   vec3 skinSurface(vec3 p,vec3 N,float edge,float blush){
     vec2 st=vec2(p.x+.43*p.z,p.y-.37*p.z);
     vec2 st2=vec2(.71*p.z+.34*p.y-.57*p.x,.71*p.x+.67*p.y+.28*p.z);
     vec3 fine=texture2D(skinGrain,st*.084).rgb-.5;
     fine+=.73*(texture2D(skinGrain,st2*.108).rgb-.5);
     fine+=.44*(texture2D(skinGrain,p.zy*.143).rgb-.5);
     vec3 crossGrain=texture2D(skinGrain,vec2(p.x-.91*p.z,p.y+.42*p.x)*.137).rgb-.5;
     fine=mix(fine,.63*fine+1.05*crossGrain,smoothstep(145.,155.,p.y));
     fine*=grainReady;
     float variation=noise(st*.69)-.5+.56*(noise(st2*1.85)-.5);
     float pore=clamp(-fine.b,0.,.61);
     float relief=fine.r-.78*pore;
     float y=p.y,x=abs(p.x),front=smoothstep(3.9,7.2,p.z);
     vec3 neutral=vec3(.871,.728,.691);
     vec3 color=neutral;
     float lips=0.,nose=0.,cheeks=0.,shade=0.;
     if(y>151.){
       vec2 uv=(p.xy-vec2(-8.,154.))/vec2(16.,20.);
       // Transfer only the facial *detail*, not the flat photographed base
       // colour. Fade each landmark independently well inside the source crop.
       float eyeX=x-3.115,eyeY=y-165.37;
       float orbit=1.-smoothstep(1.,1.47,length(vec2(eyeX/1.89,eyeY/1.23)));
       float brow=1.-smoothstep(.67,1.26,length(vec2((x-2.89)/1.91,(y-167.56)/1.09)));
       float muzzle=1.-smoothstep(.63,1.18,length(vec2(x/3.14,(y-158.52)/2.43)));
       float ridge=1.-smoothstep(.55,1.28,length(vec2(x/2.38,(y-162.18)/3.69)));
       float landmarks=max(max(muzzle,ridge),max(brow,orbit));
       float wash=(1.-smoothstep(.41,.96,length(vec2(x/6.,(y-163.)/9.4))));
       float mask=front*max(landmarks,.6*wash)*smoothstep(154.,155.8,y)*(1.-smoothstep(170.,173.,y));
       vec3 pigment=texture2D(complexion,uv).rgb;
       vec3 delta=pigment-vec3(.8863,.7294,.6941);
       // Skin grain, capillary tint and lighting continue around the temples
       // and underneath the chin. Only landmark residuals come from the atlas.
       vec3 blushTone=vec3(.017,-.021,-.012)*g(x,4.05,2.42)*g(y,162.39,2.24)*smoothstep(1.1,6.9,p.z);
       color+=blushTone+delta*mask*pigmentReady;
       color+=vec3(.012,.008,.008)*g(x,0.,4.1)*g(y,161.,6.3)*front;
       // The source has an open eye baked into it. Replace that entire
       // socket with skin, including BOTH corners. Shade the moving folds in
       // centimetres on the deformed surface, never by stretching a UV strip.
       float t=eyeX/1.465,arc=max(0.,1.-t*t);
       float hi=165.22+.129*t+.74*pow(arc,.9)*(1.-.18*t);
       float lo=165.22+.129*t-.32*pow(arc,1.09)*(1.-.3*t);
       float h=hi-lo,eyeLevel=y-.285*blink*h*g(y,.5*(hi+lo),.815);
       float upper=hi-.86*blink*h,lower=lo+.14*blink*h;
       float du=eyeLevel-upper,dl=lower-eyeLevel;
       float roll=1.-smoothstep(.86,1.16,abs(t));
       float socket=1.-smoothstep(.92,1.47,length(vec2(eyeX/1.88,(eyeY-.09*t)/.995)));
       float socketTint=g(eyeX,.18,1.81)*g(eyeY,0.,1.17);
       vec3 bare=neutral+blushTone+vec3(.006,-.023,-.017)*socketTint;
       float rim=roll*g(du,.008,.039+.031*(1.-blink));
       float crease=roll*g(du,.28+.24*blink,.059+.037*blink)*(1.-.84*blink);
       float under=g(eyeX,.04,1.36)*g(dl,.225,.244);
       float corner=g(abs(t),1.,.126)*g(eyeLevel,165.22+.129*t,.193);
       bare*=1.-.05*socketTint-.06*under-.08*corner;
       bare*=1.-.126*crease-.115*roll*g(du,.067,.122)-.108*roll*g(dl,.025,.066);
       bare=mix(bare,vec3(.185,.103,.11),.8*rim);
       bare+=vec3(.034,.024,.022)*roll*g(du,.24,.18)*blink;
       color=mix(color,bare,front*socket);
       float centre=158.51+.054*g(x/2.18,.31,.19)-.033*g(x/2.18,.77,.16);
       float cavity=(1.-smoothstep(.098,.2,abs(y-centre)))*(1.-smoothstep(1.12,2.05,x));
       color=mix(color,vec3(.148,.045,.057)+vec3(.094,.036,.038)*g(y,centre-.12,.065),cavity*front);
       lips=g(x,0.,1.67)*g(y,158.32,.78)*front;
       nose=g(x,0.,1.05)*g(y,162.,1.68)*front;
       cheeks=g(x,3.97,1.82)*g(y,163.02,1.58)*front;
       float temple=smoothstep(3.82,8.68,x)*smoothstep(154.,164.,y);
       float hairline=173.29-.105*sq(clamp(p.x+.53,-6.7,6.7))-.48*temple;
       shade=.088*temple+.135*smoothstep(3.58,7.56,-p.x)*g(y,165.8,6.72);
       shade+=.58*smoothstep(hairline-2.04,hairline+.34,y);
       shade+=.24*(1.-smoothstep(-1.,3.,p.z))*smoothstep(159.,164.,y);
       float ear=smoothstep(7.56,8.37,x)*(1.-smoothstep(1.92,2.4,abs(p.z)))*g(y,163.3,3.75);
       shade*=1.-.78*ear;
       shade+=ear*(.19*g(y,163.,.91)*g(p.z,.09,.54)+.33*g(y,162.86,.34)*g(p.z,.34,.3));
       shade+=front*(.045*g(x,3.2,1.91)*g(y,165.53,.92)+.086*g(x,0.,1.52)*g(y,160.44,.33));
     }
     // The same pigment, fine-scale diffusion and specular field reach the
     // ears, throat, hands and feet; only local blood flow varies by region.
     float flow=.051*fine.g+.026*variation+.057*blush;
     color+=vec3(.29,-.74,-.58)*flow+vec3(.055,.063,.068)*relief;
     color*=pow(skin/vec3(1.,.812,.737),vec3(1.-.45*lips));
     vec3 key=normalize(vec3(.54,.56,.83));
     float scatter=smoothstep(-.88,1.06,dot(N,key));
     float bounce=smoothstep(-.65,.89,dot(N,normalize(vec3(-.91,.06,.35))));
     vec3 light=vec3(.567,.496,.475)+scatter*vec3(.393,.45,.486)+.067*bounce+.07*edge;
     color*=light*(1.-vec3(.86,1.,1.)*min(.82,shade));
     float spec=sat(dot(N,normalize(key+vec3(0.,0.,1.))));
     float sheen=(.023+.009*cheeks)*pow(spec,17.);
     sheen+=(.012+.085*nose+.097*lips+.021*cheeks)*pow(spec,88.);
     color+=sheen*clamp(.88+2.03*relief+.41*fine.g,.14,1.8)*(1.-shade);
     return color+vec3(.036,.04,.047)*pow(1.-sat(edge),3.);
   }
   #endif
   void main(){
     vec3 r=vRest;

     float s=vTex.y, u=vTex.x;
     float top=hem-s+vHemBias;
     vec3 N=normalize(vN), wn=normalize(vNormal);
     if(!gl_FrontFacing){N=-N;wn=-wn;}
     float edge=max(0.,N.z);
     float facing=dot(N,normalize(vec3(-.59,.47,.73)));
     float lit=.115+.49*smoothstep(-.59,1.01,facing)+.196*smoothstep(-.061,.13,facing)+.17*smoothstep(.53,.714,facing);
     // Broad reflected light underneath the yarn, continuous into a tear.
     float silkZone=style==5.||style==3.?0.:smoothstep(-.25,.25,top);
     lit=mix(lit,.07+.66*smoothstep(-.93,1.24,facing)+.23*edge,silkZone);
     vec3 axis=mix(partnerA,partnerK,sat((vWorld.y-partnerA.y)/max(1.,partnerK.y-partnerA.y)));
     axis=mix(axis,partnerH,sat((vWorld.y-partnerK.y)/44.));
     vec3 opposite=axis-vWorld;
     float ao=(.075+.17*sat(dot(normalize(opposite),wn)))*(1.-smoothstep(6.,15.,length(opposite)));
     float floorOcclusion=.18*exp(-max(vWorld.y,0.)*.68)*smoothstep(-.35,.21,viewMatrix[1].z);
     float rim=pow(1.-sat(edge),3.2);
     float glow=smoothstep(.22,.8,dot(N,vec3(.85,.31,-.15)));
     float opacity=1.;vec3 col=vec3(0.);vec3 ink=vec3(.37,.17,.21);
     #ifndef HOSE
     ao*=1.-smoothstep(69.,78.,s);
     vec3 chart=tissue.xyz;
     float arm=tissue.w;
     float blush=g(s,52.,4.9)*max(.12,wn.z)+g(s,8.,2.55)*abs(wn.x)*.6+g(s,-14.6,2.8)*.38;
     blush+=.29*(1.-smoothstep(1.,3.,r.y))+.31*arm*g(r.y,116.,2.7);
     vec3 base=skinSurface(chart,N,edge,blush);
     base*=1.-.054*silkZone;
     base*=1.-ao-floorOcclusion;
       // Curved nail beds are embedded into the toe surface, with an inset
       // cuticle, a soft bevel and a reflection continuous across patches.
       float sole=(1.-smoothstep(.55,2.2,r.y))*(1.-smoothstep(1.,5.,s));
       float ball=g(r.z,12.9-.046*sq(r.x+2.7),2.34);
       float pad=sole*(.57*ball+.45*g(r.z,-1.,2.4)+.16);
       float toe=smoothstep(13.,16.,r.z+.054*sq(r.x+3.3));
       float warmth=.61*pad+max(0.,anatomy.w)*(.29+.52*sole);
       base+=vec3(.043,-.093,-.058)*warmth;
       base*=1.+min(anatomy.w,0.)*.38;
       float lineZ=r.z+.043*sq(r.x+2.4);
       float ballLift=.52*g(r.x,-2.6,1.7)+.38*g(r.x,1.62,2.7);
       float cushion=g(lineZ,13.35,1.78)*ballLift;
       base+=sole*(.056*g(r.z,6.6,3.1)+.087*cushion);
       base-=vec3(.046,.081,.074)*sole*g(lineZ,15.75,.44)*ballLift;
       base+=.032*toe*pow(max(0.,dot(N,normalize(vec3(-.12,.41,1.)))),17.);
       base+=vec3(.015,.025,.026)*g(r.y,1.73,1.3)*toe;
       base-=vec3(.035,.073,.048)*sole*(g(r.z,.12*r.x+7.9+.038*r.x*r.x,.07)+.66*g(r.z,8.31+.12*r.x+.037*r.x*r.x,.056))*g(r.x,-.5,1.9);
       float fold=g(lineZ,15.81+.19*sin(3.1*r.x+.14),.096)*g(r.x,.18,4.31);
       base-=sole*fold*vec3(.015,.043,.032);
       base+=sole*vec3(.035,.046,.038)*g(r.z,6.65,3.51)*g(r.x,-1.6,2.41);
       float pressure=.34*g(r.x,-2.84,1.13)+.32*g(r.x,1.55,2.42);
       base+=sole*vec3(.044,-.059,-.042)*pressure*g(lineZ,13.5,1.59);
       // Two faint folds follow the local joint, not a line across the foot.
       float joint=(-s-11.8)*.25+.029*sq(anatomy.x);
       float ip=mix(.438,.356,smoothstep(-2.32,-1.92,r.x));
       float crease=(g(joint,ip,.016)+.51*g(joint,ip+.046,.012))*g(anatomy.x,0.,.8);
       base-=vec3(.018,.049,.04)*crease*smoothstep(.38,.83,anatomy.z);
       base+=vec3(.024,-.027,-.016)*g(joint,ip,.121)*toe;
       vec2 f=anatomy.xy;
       float bed=pow(pow(abs(f.x),3.6)+pow(abs(f.y+.1*f.x*f.x),3.6),.277778);
       float nailFace=smoothstep(.31,.5,anatomy.z)*toe;
       float feather=clamp(fwidth(bed)*.6,.028,.18);
       float polish=(1.-smoothstep(.986-feather,.986+feather,bed))*nailFace;
       vec3 lacquer=nail*mix(.69,1.10,lit)+.028;
       lacquer+=.156*g(f.x,-.41,.16)*g(f.y,-.25,.55)+.098*g(f.y,-.67,.15)*g(f.x,.28,.48);
       lacquer+=.074*g(f.y,.78-.11*f.x*f.x,.075)+.062*g(f.y,-.85+.28*sq(f.x),.17);
       lacquer+=.24*pow(max(0.,dot(N,normalize(vec3(-.25,.29,1.)))),100.);
       lacquer-=.065*smoothstep(.81,1.,bed);
       base-=vec3(.059,.121,.097)*g(bed,1.059,.086)*nailFace;
       base=mix(base,lacquer,polish);
       if(s>100.){
         float x=abs(r.x),y=r.y;
         float a=g(y,152.29,2.52)*smoothstep(1.,5.1,r.z)*g(x,0.,4.33);
         float b=g(y,132.,3.6)*g(x,15.,3.4);
         float c=g(y,163.,.85)*smoothstep(7.8,8.49,x)*g(r.z,.15,.48);
         base*=1.-.176*a-.18*b-.126*c;
         if(y>145.){
           float neck=smoothstep(145.,151.,y)*(1.-smoothstep(154.5,156.,y));

           float jaw=154.73+.31*r.x+.088*x*x;
           float shadow=smoothstep(jaw-3.42,jaw-1.68,y)*smoothstep(.5,4.8,r.z)*(1.-smoothstep(5.1,8.8,r.z));
           base*=1.-neck*vec3(.37,.458,.478)*shadow;
         }
         float fold=y-107.67+.68*x*x;
         base*=1.-smoothstep(4.,8.,r.z)*g(x,0.,.352)*(.12*g(fold,.05,.62)+.35*g(fold,.14,.27));
         if(y<85.&&x>16.)base=mix(base,mix(base,nail,.46)+.028,polish+(.89*(1.-smoothstep(.96-feather,1.+feather,bed))*smoothstep(.48,.82,anatomy.z)));
       }
       col=base;
     #endif
     #ifdef HOSE
       if(top<0.)discard;
       vec2 tension;
       float occlusion;
       vec4 tear=damage(vKnit,tension,occlusion);
       if(tear.x+tear.w+occlusion<.001)discard;
       float contact=1.-smoothstep(.025,1.6,air);
       float stretched=max(strain,0.);
       float area=max(.65,1.+strain);
       float fore=r.z+.046*sq(r.x+2.55);
       float toeCap=smoothstep(15.75,16.22,fore)*step(s,0.);
       float heel=(1.-smoothstep(-.36,2.72,r.z+.12*sq(r.x)))*(1.-smoothstep(2.48,4.64,r.y));
       float reinforced=max(toeCap,heel);
       // A toe box is knitted across the foot. Switch to the transverse
       // chart before the closing seam, where cylindrical UVs become singular.
       float soleSide=1.-smoothstep(.65,1.76,r.y);
       float roll=smoothstep(18.77,20.54,fore);
       vec2 toeUV=vec2(r.x*10.8,(r.z+roll*(1.21-r.y)*(1.-2.*soleSide))*8.15);
       vec2 stitch=vec2(358.*vKnit.x,9.1*vKnit.y)-tension*vec2(1.06,.57);
       vec2 field=vec2(r.x+.71*r.z,s);
       float nap=noise(field*vec2(3.3,1.36))-.5;
       float slub=noise(vec2(u*27.,s*7.9))-.5;
       float grain=noise(field*34.6)-.5;
       stitch+=vec2(.15*nap,.22*nap+.076*slub);
       float fiber=mix(weave(stitch),weave(toeUV),smoothstep(15.6,16.8,fore)*step(s,0.));
       fiber*=1.-.54*reinforced;
       float band=1.-smoothstep(3.7,3.82,top);
       float trim=max(line(top-.34,.086),max(line(top-3.43,.061),line(top-4.28,.109)));
       float embroidery=0.,petal=0.,gridShade=0.,knot=0.;
       float coverage=1.;
       // Beer attenuation of the yarn only. No skin colour is used here.
       // A lifted fold is seen through two layers. Avoid counting the
       // grazing path length twice as the underside comes into view.
       float path=mix(.52+.48*edge,.135+.865*edge,contact);
       float yarnWeight=mix(.70,.48,smoothstep(9.,32.,s))-.058*smoothstep(51.,74.,s);
       float pale=smoothstep(.44,.93,dot(tint,vec3(.26,.62,.12)));
       float optical=yarnWeight*(1.-.29*pale)*mix(.83,1.,contact)/(path*max(.75,area));
       float stocking=1.-pow(max(.004,1.-density),optical);
       float yarn=(.118+.099*pale)*fiber+.039*slub+.026*nap+.058*grain;
       stocking=sat(stocking+4.*stocking*(1.-stocking)*yarn);
       if(style==3.){
         float pitch=u*31.,by=s*.49;
         vec2 bias=vec2(pitch+by,pitch-by);
         float w=.046*clamp(inversesqrt(area),.68,1.19);
         vec2 threads=vec2(thread(bias.x,w),thread(bias.y,w));
         knot=threads.x*threads.y;
         float mesh=threads.x+threads.y-knot;
         float under=max(thread(bias.x-.018,w*1.68),thread(bias.y+.018,w*1.68));
         gridShade=max(0.,under-mesh)*contact*(1.-reinforced);
         knot*=1.-reinforced;
         float core=max(thread(bias.x+.014,w*.24),thread(bias.y-.014,w*.24));
         petal=sat(core-.24*mesh)*(1.-reinforced);
         coverage=mix(mesh,1.,reinforced);
         stocking=mix(sat(.11+.97*density-.12*stretched),.78+.18*density,reinforced);
       }
       if(style==4.||style==1.){
         float gap=style==1.?5.45:7.25;
         vec2 lUV=vec2(8.*u,1.-top/gap);
         float flower=texture2D(lace,lUV).a;
         float below=texture2D(lace,lUV+vec2(.0028,-.005)).a;
         band=1.-smoothstep(.16,.29,top);
         trim=max(line(top-.12,.085),max(line(top-gap,.085),line(top-(gap+.45),.053)));
         float laceZone=1.-smoothstep(gap-.08,gap+.05,top);
         float net=max(thread(u*94.+top*1.48,.058),thread(u*94.-top*1.48,.058));
         embroidery=flower*laceZone;petal=max(0.,flower-below)*laceZone;
         stocking=mix(stocking,sat(.062+net*.25+flower*.86+below*.11),laceZone);
       }
       if(style==2.){band*=.42;trim=line(top-3.77,.051);}
       float backSeam=detail*line(min(fract(u),1.-fract(u)),.0024)*smoothstep(3.,8.,s);
       float welt=max(band,trim);
       float seam=line(fore-15.98,.034)*step(s,0.);
       float seamStitch=line(fore-16.094,.017)*step(s,0.)*thread(r.x*6.9,.34);
       float toeSeam=line(r.y-.971+.067*r.x,.041)*smoothstep(19.73,20.31,fore);
       float cover=max(welt,max(.6*seam+.43*seamStitch,backSeam));
       float alpha=mix(stocking*coverage,.987,cover);
       float endBand=smoothstep(18.81,20.45,fore)*step(s,0.);
       float extra=reinforced*(style==3.?.26:.53+.32*endBand)*mix(.48,1.,contact)/(1.+.86*stretched);
       alpha=mix(alpha,1.,extra);
       alpha+=gridShade*.19*(1.-reinforced);
       // Only the surviving yarn tints a hole. The lip is a fine bundle of
       // the selected material, never an opaque painted outline.
       tear.y*=1.-.65*reinforced;
       alpha*=1.-tear.y;
       alpha=mix(alpha,.89,tear.z*.53)*tear.x+tear.w;

       // Elliptical half-vector lobe aligned with the deformed course and
       // wale. A broad softbox reflection sits beneath the narrow yarn glint.
       vec3 across=vWeft-N*dot(vWeft,N);
       across*=inversesqrt(max(.00001,dot(across,across)));
       vec3 along=cross(N,across);
       vec3 H=normalize(vec3(-.335,.235,1.));
       float nh=sat(dot(N,H));
       float elliptic=exp(-sq(dot(H,across)/.178)-sq(dot(H,along)/.47))*smoothstep(.52,.93,nh);
       float velvet=smoothstep(.12,.88,edge)*g(N.x,-.39,.22)*g(N.y,.13,.91);
       float softbox=exp(-sq(dot(H,across)/.39)-sq(dot(H,along)/.73))*smoothstep(.42,.91,nh);
       float sparkle=.186*elliptic+.148*softbox+.087*pow(nh,56.)+.074*velvet;
       float fresnel=.067*rim+.079*glow+.048*pow(1.-edge,1.55);
       fresnel+=(1.-contact)*(.074*pow(1.-edge,1.7)+.062*elliptic);
       float sheen=gloss*(1.-.49*welt)*(1.-.21*reinforced)*(1.+.45*fiber+.22*grain+.14*stretched)*(1.-.59*tear.y);
       vec3 cloth=tint*mix(.556,.966,lit)+mix(vec3(.011,.006,.02),vec3(.057,.045,.061),lit);
       cloth*=1.-.14*band-.17*trim-.037*reinforced;
       cloth+=vec3(.99,.973,1.)*(.017*fiber+.026*grain+fresnel*(.25+gloss)+.016*reinforced);
       cloth+=vec3(1.,.978,1.)*sheen*(sparkle+.092*tension.x);
       cloth+=vec3(.15,.16,.17)*pale*fiber;
       cloth+=.048*line(top-.79,.029)*band+.02*thread(top*10.,.21)*band;
       cloth+=.075*embroidery*lit+petal*(.104+.11*gloss)-.026*knot;
       cloth-=.048*toeSeam+.038*seam+.047*gridShade;
       cloth+=.049*seamStitch+.024*thread(r.x*8.2,.24)*toeSeam;
       cloth*=1.-ao-floorOcclusion-.043*contact*(1.-edge);
       float shade=occlusion*contact*(1.-tear.x)*(1.-alpha);
       col=mix(cloth,vec3(.17,.09,.065),shade/max(.001,alpha+shade));
       opacity=sat(alpha+shade)*(gl_FrontFacing?1.:mix(.52,.73,contact));
       if(opacity<.002)discard;
       ink=mix(vec3(.084,.055,.096),tint,.36);
     #else
       if(style<5.){
         col*=1.-.11*g(top,-.025,.27);
         // Soft displaced shadow on the fixed receiver only.
         vec3 delta=vWorld-grip-(pull-.77*gripNormal)*extent*.47;
         float occlusion=exp(-dot(delta,delta)/(1.4+extent*1.23))*sat(dot(wn,gripNormal));
         col*=1.-occlusion*smoothstep(0.,2.63,extent)*(style==3.?.056:.215);
       }
     #endif
     float outline=1.-smoothstep(.032,.184,edge);
     #ifndef HOSE
       outline=0.;
     #endif
     outline*=1.-.84*smoothstep(149.,155.,r.y);
     gl_FragColor=vec4(mix(col,ink,outline*.56),opacity);
   }`;
 const texture=embroidery();
 // One shared texture for both skin material instances. The renderer sleeps
 // between changes, so a completed decode must request its own frame.
 const pigmentReady={value:0},grainReady={value:0};
 const skinGrain=new T.TextureLoader().load(AtelierSkinGrain,()=>{
   grainReady.value=1;
   if(typeof request==='function')request();
 });
 skinGrain.wrapS=skinGrain.wrapT=T.RepeatWrapping;
 skinGrain.anisotropy=4;
 const complexion=new T.TextureLoader().load(AtelierComplexion,()=>{
   pigmentReady.value=1;
   if(typeof request==='function')request();
 });
 complexion.anisotropy=4;
 function vec(color){return new T.Vector3(...color.slice(1).match(/../g).map(c=>parseInt(c,16)/255))}
 function materials(){
   let uniforms={};
   const config={blink:0,grip:new T.Vector3(),gripNormal:new T.Vector3(),pull:new T.Vector3(),extent:0,skin:vec('#ffd3c3'),tint:vec('#221b28'),nail:vec('#e39998'),
     gloss:.5,density:.65,hem:80,style:0,detail:0,bustSize:.5,partnerK:new T.Vector3(),partnerA:new T.Vector3(),partnerH:new T.Vector3(),
     lace:texture,holeCount:0,charts:Array.from({length:28},()=>new T.Vector4()),cuts:Array.from({length:28},()=>new T.Vector4())};
   for(let key in config)uniforms[key]={value:config[key]};
   uniforms.skinGrain={value:skinGrain};uniforms.grainReady=grainReady;
   uniforms.complexion={value:complexion};uniforms.pigmentReady=pigmentReady;
   uniforms.eyeC={value:new T.Vector4(3.115,165.37,1.55,1)};uniforms.eyeLid={value:new T.Vector4(.74,.32,165.22,0)};
   const create=defines=>new T.ShaderMaterial({defines,uniforms,vertexShader:vertex,fragmentShader:fragment});
   const body=create({}),fabric=create({HOSE:1});
   fabric.transparent=true;fabric.depthWrite=false;fabric.side=T.DoubleSide;fabric.forceSinglePass=false;
   function set(s,cuts,opposite,fresh,opening=1){
     const u=uniforms;
     const E=AtelierFigure.eye,ES=E.ry/2.05;
     u.eyeC.value.set(E.x,E.y-.05,E.half,ES);u.eyeLid.value.set(.80*ES,.33*ES,E.y-.20,0);
     u.skin.value=vec(s.skin);u.nail.value=vec(s.nail);u.tint.value=vec(s.color);u.bustSize.value=(s.bust??50)*.01;
     u.hem.value=s.hem;u.gloss.value=s.gloss/100;u.density.value=1-s.transparency/100;u.style.value=s.style;u.detail.value=+s.seam;
     u.partnerA.value.fromArray(opposite.ankle);u.partnerK.value.fromArray(opposite.knee);u.partnerH.value.set(opposite.side*10,96,0);
     u.holeCount.value=cuts.length;
     cuts.forEach((item,i)=>{
       const t=item===fresh?opening:1;
       const snap=1-Math.max(0,1-2.55*t)**3;
       u.charts.value[i].fromArray(item.chart);
       u.cuts.value[i].set(item.width*(.08+.92*snap),item.size*(.18+.82*snap),item.tilt,1-(1-t)**2);
     });
   }
   return {uniforms,body,fabric,set};
 }
 return {materials};
})();

