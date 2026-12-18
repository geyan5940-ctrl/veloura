// Convex corneal caps, tapered lashes and incisors fit the same anatomical
// margins as the continuous facial mesh. Coordinates are in rest centimetres.
window.AtelierPortrait=(()=>{
  const T=THREE,V=T.Vector3,{eye,globe,lids,mouth,opening}=AtelierFigure;
  const {min,max,PI,sin,cos,abs,floor,exp}=Math;
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
  const bell=(x,r)=>exp(-((x/r)**2));
  const shade=(rgb,k)=>rgb.map(x=>x*k);
  // Intersect the actual triangles, not an approximating sphere. This binds
  // the roots and the return edges of the lids and lips to the facial relief.
  function depthAt(geo){
    const r=geo.attributes.rest,idx=geo.index.array,bins=new Map();
    for(let k=geo.groups[2].start;k<idx.length;k+=3){
      const a=idx[k],b=idx[k+1],c=idx[k+2];
      if(r.getZ(a)<4||r.getY(a)<155||r.getY(a)>170)continue;
      const x=r.getX(a),y=r.getY(a),z=r.getZ(a),u=r.getX(b)-x,v=r.getY(b)-y,p=r.getX(c)-x,q=r.getY(c)-y;
      const det=u*q-p*v;
      if(det<1e-8)continue;
      const tri={x,y,z,u,v,p,q,det,bz:r.getZ(b)-z,cz:r.getZ(c)-z};
      for(let i=floor(x+min(0,u,p));i<=floor(x+max(0,u,p));i++)for(let j=floor(y+min(0,v,q));j<=floor(y+max(0,v,q));j++){
        const key=i+32*j;
        if(!bins.has(key))bins.set(key,[]);
        bins.get(key).push(tri);
      }
    }
    return (x,y)=>{
      for(const a of bins.get(floor(x)+32*floor(y))||[]){
        const dx=x-a.x,dy=y-a.y,b=(dx*a.q-dy*a.p)/a.det,c=(dy*a.u-dx*a.v)/a.det;
        if(b>=-1e-6&&c>=-1e-6&&b+c<=1.000001)return a.z+b*a.bz+c*a.cz;
      }
      throw Error(`Facial landmark outside skin: ${x}, ${y}`);
    };
  }

  function create(geo,skinUniform){
    const root=new T.Group(),surface=depthAt(geo);
    root.name='Veloura · 面部结构';root.matrixAutoUpdate=false;
    let seed=502;
    const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
    const material=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{skin:skinUniform},
      vertexShader:`attribute vec3 albedo;attribute vec2 response;
        varying vec3 N,C;varying float gloss;uniform vec3 skin;
        void main(){
          N=normalMatrix*normal;gloss=response.y;
          C=albedo*pow(skin/vec3(1.,.812,.737),vec3(response.x));
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying vec3 N,C;varying float gloss;
        void main(){
          vec3 n=normalize(N);if(n.z<0.)n=-n;
          float lit=smoothstep(-.81,1.06,dot(n,normalize(vec3(-.59,.47,.73))));
          float bounce=.5+.5*dot(n,normalize(vec3(.86,-.33,.47)));
          vec3 light=vec3(.62,.53,.55)+lit*vec3(.343,.39,.425)+.083*n.z+.04*bounce;
          float spec=max(0.,dot(n,normalize(vec3(-.24,.34,1.))));
          vec3 color=C*mix(light,vec3(1.),.28)+gloss*(.28*pow(spec,16.)+.72*pow(spec,84.));
          gl_FragColor=vec4(color,1.);
        }`});
    const lashes=[],blink={value:0};
    let vertices=[],colors=[],response=[],indices=[];
    function grid(n,m,at){
      for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
        const [x,y,z,rgb,tone=0,gloss=0]=at(i/n,j/m),id=vertices.length/3;
        vertices.push(x,y,z);colors.push(...rgb);response.push(tone,gloss);
        if(i&&j){const a=id-m-2;indices.push(a,id-1,id,id,a+1,a)}
      }
    }
    function finish(name,shader=material){
      const geometry=new T.BufferGeometry();
      for(const [key,data,size] of [['position',vertices,3],['albedo',colors,3],['response',response,2]]){
        geometry.setAttribute(key,new T.Float32BufferAttribute(data,size));
      }
      geometry.setIndex(indices);geometry.computeVertexNormals();
      const mesh=new T.Mesh(geometry,shader);mesh.name=name;root.add(mesh);
      vertices=[];colors=[];response=[];indices=[];return mesh;
    }
    // Small tapered tubes for individual eyebrow hairs and eyelashes.
    function strand(path,radius,color,tone=0){
      const points=Array.from({length:6},(_,i)=>new V(...path(i/5)));
      const rings=points.map((p,i)=>{
        const t=points[min(5,i+1)].clone().sub(points[max(0,i-1)]).normalize();
        const a=new V(-t.y,t.x,0).normalize(),b=new V().crossVectors(t,a);
        return [p,a,b];
      });
      grid(5,4,(u,v)=>{
        const [center,a,b]=rings[Math.round(5*u)],r=radius*(1-.97*u**1.45);
        const p=center.clone().addScaledVector(a,r*cos(2*PI*v)).addScaledVector(b,r*sin(2*PI*v));
        return [p.x,p.y,p.z,color,tone];
      });
    }

    // The pupil, limbal ring and iris fibres are shaded on the curved eye.
    // Only the studio reflection moves in view space as the head turns.
    const cornea=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{blink},
      vertexShader:`attribute vec3 albedo;attribute vec2 response;
        varying vec3 iris;varying vec2 rim;varying vec3 N;
        void main(){
          iris=albedo;rim=response;N=normalMatrix*normal;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying vec3 iris;varying vec2 rim;varying vec3 N;uniform float blink;
        float band(float d,float w){return exp(-d*d/(w*w));}
        void main(){
          float close=blink*(rim.x+rim.y);
          vec2 margins=rim-vec2(.86,.14)*close;
          if(abs(iris.z)>1.035||min(margins.x,margins.y)<-.046||blink>.988)discard;
          vec2 p=iris.xy;
          float r=length(p),a=atan(p.y,p.x);
          float t=iris.z,duct=1.-smoothstep(-.96,-.769,t);
          float aa=clamp(fwidth(r),.012,.08);
          vec3 white=mix(vec3(.775,.741,.734),vec3(.694,.385,.392),.64*pow(abs(t),2.)+.45*duct);
          float fibre=.24*sin(73.*a+7.*r)+.33*sin(39.*a+sin(32.*r+a))+.27*sin(131.*a-13.*r);
          vec3 brown=vec3(.252,.17,.137)*(.98-.41*p.y+.19*fibre*band(r-.44,.14));
          brown=mix(vec3(.064,.043,.058),brown,smoothstep(.277-aa,.326+aa,r+.012*fibre));
          brown=mix(brown,vec3(.103,.072,.088),smoothstep(.469,.64,r));
          vec3 col=mix(brown,white,smoothstep(.592-aa,.684+aa,r));
          float light=.954-.368*band(margins.x,.215)-.172*band(margins.y,.098)-.236*t*t;
          col*=light;
          vec3 n=normalize(N);if(n.z<0.)n=-n;
          vec2 h=n.xy-vec2(.34,.142);
          float shine=band(length(h),.145);
          col+=vec3(.085,.103,.127)*shine;
          col+=vec3(.029,.032,.043)*band(p.y-.18,.135);
          vec2 window=p-vec2(.076,.155)-.07*h;
          col+=.81*band(length(window),.047)+.36*band(length(window-vec2(.053,-.027)),.021);
          col+=vec3(.15,.113,.119)*band(margins.y-.01,.03)*band(t+.06,.69);
          gl_FragColor=vec4(col,1.);
        }`});
    for(const side of [-1,1]){
      const label=side<0?'右':'左';
      const cx=eye.x-.031+side*.008,cy=165.399+side*.012;
      // A complete globe recessed under the lid roll. Margins and reflection
      // are evaluated on this surface, so nothing can float in front of it.
      grid(128,80,(u,v)=>{
        const a=u*2*PI,b=v*PI,x=eye.x+eye.rx*sin(a)*sin(b),y=eye.y+eye.ry*cos(b);
        const t=(x-eye.x)/eye.half,[high,low]=lids(t),front=cos(a)*sin(b);
        const dome=.032*bell(Math.hypot(x-cx,y-cy),.52)*max(0,front);
        const z=eye.z-eye.slope*(x-eye.x)+eye.rz*(front-1)+dome;
        return [side*x,y,z,[side*(x-cx),y-cy,t],high-y,y-low];
      });
      finish(label+'眼 · 眼球与角膜',cornea);
      for(const upper of [true,false]){
        const targets=[],sign=upper?1:-1,amount=upper?54:23;
        for(let j=0;j<amount;j++){
          const t=-.79+(j+rand())/amount*1.794;
          const len=(upper?.277:.114)*(.32+.67*rand())*smooth(-.88,-.36,t);
          const x=eye.x+eye.half*t,y=lids(t)[upper?0:1]+sign*(upper?.018:.021);
          const z=surface(x,y)+.005,slant=.17+.61*t+.26*rand();
          const [hi,lo]=lids(t),shut=mix(lo,hi,.14)+sign*.018;
          const dest=globe(x,shut)+.151;
          const rgb=upper?[.153,.109,.115]:[.528,.334,.312];
          strand(v=>{
            for(let k=0;k<5;k++)targets.push(shut-y-(upper?1.31:0)*len*v,dest-z);
            return [side*(x+slant*v*len),y+sign*len*v*(.22+.63*v),z+len*v*.91];
          },
            (upper?.011:.005)*(.58+.66*rand()),shade(rgb,.75+.58*rand()),.46);
        }
        const pos=finish(label+(upper?'上睫毛':'下睫毛')).geometry.attributes.position;
        lashes.push({pos,open:pos.array.slice(),delta:new Float32Array(targets)});
      }
    }
    // The dental arch is rigid in skull space. Crown depth falls away at
    // the canines; the moving inner lip walls occlude it in the depth buffer.
    for(const side of [-1,1])for(let j=0;j<3;j++){
      grid(20,16,(u,v)=>{
        const x=side*([.002,.618,1.089][j]+[.614,.47,.414][j]*u);
        const inset=(2*u-1)**6,mid=mouth(x/2.18);
        const y=mid+mix(-.22+.056*inset+.032*j,.335,v);
        const z=10.035-.266*x*x+.027*sin(PI*u)-.039*inset-.081*v*v-.04*j;
        const light=(.89+.072*sin(PI*u))*(1-.45*v-.087*j-.116*x*x-.11*inset);
        return [x,y,z,shade([.765,.673,.65],light),0,.016];
      });
    }
    const teeth=finish('上颌 · 牙弓');
    // Rounded tongue surface, behind the teeth and attached to the jaw.
    grid(48,22,(u,v)=>{
      const x=2.78*(u-.5),t=2*v-1;
      const y=158.08-.22*x*x+.29*t;
      const z=9.754-.32*x*x-.35*t*t-.064*bell(x,.18);
      const k=(.75-.31*t*t-.18*x*x)*(1-.15*bell(x,.18));
      return [x,y,z,shade([.565,.215,.254],k),.14,.015];
    });
    const tongue=finish('口腔 · 舌面');
    function fit(matrix,close,jaw,round){
      root.matrix.copy(matrix);root.matrixWorldNeedsUpdate=true;
      teeth.visible=tongue.visible=jaw>.005;
      tongue.position.y=-.68*jaw;
      tongue.position.z=-.105*round;
      if(blink.value===close)return;
      blink.value=close;
      for(const {pos,open,delta} of lashes){
        for(let i=0,j=0;i<pos.array.length;i+=3,j+=2){
          pos.array[i+1]=open[i+1]+close*delta[j];
          pos.array[i+2]=open[i+2]+close*delta[j+1];
        }
        pos.needsUpdate=true;
      }
    }
    return {root,fit};
  }
  return {create};
})();
