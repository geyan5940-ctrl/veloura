// Hair is a separate, reusable web mesh in the figure's centimetre rest frame.
// The part follows the skull, while the lengths settle back onto the shoulders.
window.AtelierHair=(()=>{
  const T=THREE,V=T.Vector3,{sin,cos,PI,abs,max,min,floor,exp}=Math;
  const mix=(a,b,t)=>a+(b-a)*t;
  const clamp=x=>max(0,min(1,x));
  const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
  const bell=(x,r)=>exp(-((x/r)**2));
  function sample(list,t){
    const f=clamp(t)*(list.length-1),i=min(list.length-2,floor(f)),k=f-i;
    const a=list[max(0,i-1)],b=list[i],c=list[i+1],d=list[min(list.length-1,i+2)];
    return b.map((v,j)=>v+.5*k*(c[j]-a[j]+k*(2*a[j]-5*v+4*c[j]-d[j]+k*(3*(v-c[j])+d[j]-a[j]))));
  }

  // Guide rays start at successive points along the part, fan over the dome,
  // wrap around the ear, then turn into the long curtain at the nape.
  const guides=[
    [[0,173.2,8.46],[1.9,173.1,8.33],[4.3,172,7.45],[6.22,169.47,6],[7.39,167.03,3.64],[8.18,165.6,.39],[8.42,162,-1.72],[8.29,157,-2.31],[8.95,151,-4.97],[10.1,145,-8.1],[11.49,136,-10.48],[11.27,126,-10.62],[9.4,117,-9.21],[9.6,110,-8.69]],
    [[0,174.42,7.91],[2.38,174.58,8.42],[4.94,173.36,7.82],[7.17,170.74,6.12],[8.5,167.74,3.33],[8.94,165.99,.25],[9.12,162.31,-1.89],[9.65,157,-2.81],[10.37,151,-5.16],[11.7,145,-8.54],[12.61,136,-10.94],[12.2,126,-11.4],[11.2,117,-9.53],[10.61,110,-9.15]],
    [[0,176.21,6.74],[2.78,176.78,7.16],[5.85,175.21,6.51],[8.02,172.33,4.85],[9.3,169.51,2.4],[9.76,165.96,-.28],[9.85,161.83,-2.41],[10.19,156.91,-4.16],[10.06,151,-6.64],[11.91,145,-9.45],[13.04,136,-12.34],[12.96,126,-12.09],[11.23,117,-10.94],[11.43,110,-10.41]],
    [[0,177.75,5.04],[3.27,178.47,5.04],[6.3,176.67,4.47],[8.91,173.71,3.07],[10.06,170.28,.87],[10.38,166.2,-1.94],[10.47,161.69,-4.04],[10.15,156.48,-5.65],[10.28,151,-8.41],[11.38,145,-10.82],[12.48,136,-13.6],[11.77,126,-13.69],[11.56,117,-11.94],[10.84,110,-10.86]],
    [[0,178.76,2.66],[3.38,179.32,2.42],[6.93,177.31,1.32],[9.05,174.51,-.63],[10.12,170.74,-3.17],[10.31,166.48,-5.26],[10.03,161.68,-6.89],[9.73,156.61,-8.46],[9.64,151,-10.62],[10.62,145,-12.59],[10.99,136,-15.22],[10.38,126,-14.58],[9.47,117,-13.08],[9.24,110,-11.64]],
    [[0,179.16,.01],[3.43,179.52,-.78],[6.55,177.86,-2.41],[8.79,174.98,-4.6],[9.42,171.15,-6.94],[9.17,166.78,-8.69],[8.8,161.98,-9.46],[8.61,156.73,-10.59],[8.21,151,-12.21],[8.97,145,-14.14],[8.68,136,-16.39],[7.43,126,-15.36],[6.54,117,-13.88],[6.16,110,-13.06]],
    [[0,179.12,-2.23],[3.13,179.32,-3.67],[5.88,177.61,-5.83],[7.42,174.51,-8.37],[7.11,170.71,-10.24],[6.89,166.39,-11.42],[6.46,161.75,-11.78],[6.16,156.62,-12.23],[5.71,151,-13.26],[5.41,145,-15.02],[5.2,136,-16.91],[4.98,126,-16.14],[4.16,117,-14.77],[4.9,110,-13.1]],
    [[0,178.87,-3.31],[2.23,178.47,-5.48],[3.52,176.95,-8.57],[4.12,174,-10.64],[4.15,170.43,-12.11],[3.82,166.27,-12.92],[3.58,161.54,-13.21],[3.14,156.59,-13.34],[2.8,151,-14.11],[3.07,145,-15.74],[2.8,136,-17.43],[1.66,126,-16.54],[2.3,117,-15.41],[3.42,110,-13.78]],
    [[0,178.87,-3.31],[0,177.95,-6.77],[0,176.06,-9.57],[0,173.67,-11.58],[0,170.23,-12.96],[0,166.27,-13.6],[0,161.54,-13.8],[0,156.59,-13.72],[0,151,-14.54],[0,145,-16.19],[0,136,-17.76],[0,126,-16.85],[0,117,-15.81],[0,110,-14.44]]
  ];
  function curtain(side,tuck){
    const rows=guides[0].map((_,i)=>guides.map((line,j)=>{
      const [x,y,z]=line[i],ear=side<0&&!tuck?bell(j,1.67)*bell(i-6,2.12):0;
      const part=(-.64+.062*j+.047*sin(j*2.53))*bell(i,1.61);
      // The tucked guides cross over the ear, then turn behind the helix.
      const tuckEdge=side>0||tuck?bell(j,2.5):0;
      const rise=1.18*bell(i-5,1.08)*tuckEdge;
      return [part+side*(x+ear*1.09),y+.29*bell(j-4,2.55)*bell(i-1,1.1)+rise,
        z+ear*4.55-tuckEdge*(1.69*bell(i-6,1.42)+.52*bell(i-5,.87))];
    }));
    const tracks=new Map();
    return (u,v)=>{
      if(!tracks.has(u))tracks.set(u,rows.map(r=>sample(r,u)));
      const [x,y,z]=sample(tracks.get(u),v);
      const ends=smooth(.74,1,v),flow=side*(1-u)*31.6,weight=smooth(0,.19,v);
      const wave=.125*sin(flow*2.5+.9*sin(v*12+flow*.28))+.072*sin(flow*4.41+v*8)+.038*sin(flow*7.3-v*6.6);
      const phase=(1-u)*side;
      const ridge=weight*(wave+.43*sin(phase*13+v*19)*smooth(.39,.91,v));
      const reach=ends*(8.59+.71*sin(flow*1.22)+.49*cos(flow*3.5)+1.27*sin(phase*7)+1.87*abs(phase));
      const sweep=side*sin(u*PI)*.62*sin(v*20+phase*7)*smooth(.33,.95,v);
      const roots=bell(v,.061),split=roots*(.054*sin(u*61)+.033*sin(u*97)+.072*cos(u*32));
      const temple=bell(u,.11)*bell(v-.27,.081);
      return new V(x+split+sweep+ridge*side*sin(PI*(1-u)*.59),
        y+reach+ridge*bell(v-.15,.15)*.51-.63*temple,
        z+ridge*cos(PI*u)+ends*.107*reach+.44*temple);
    };
  }

  // Closed oval sections, oriented across the local growth direction. Radii
  // and roll change independently to turn the broad lock over the shoulder.
  function lock(guide){
    const rows=new Map();
    return (u,v)=>{
      let row=rows.get(v);
      if(!row){
        const [x,y,z,w,d,roll]=sample(guide,v),a=sample(guide,v-.001),b=sample(guide,v+.001);
        const t=new V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
        const across=new V().crossVectors(new V(sin(roll),0,cos(roll)),t).normalize();
        const out=new V().crossVectors(t,across).normalize();
        row={p:new V(x,y,z),a:across.multiplyScalar(max(.002,w)),b:out.multiplyScalar(max(.002,d))};rows.set(v,row);
      }
      const q=2*PI*u+.18*sin(v*10),ridge=1+.043*sin(7*q+v*5)+.028*cos(12*q-v*4);
      return row.p.clone().addScaledVector(row.a,ridge*cos(q)).addScaledVector(row.b,ridge*sin(q));
    };
  }
  const overShoulder=[
    [-.69,174.11,7.92,.06,.06,0],[-3.22,175.05,8.16,.95,.94,0],[-5.82,173.06,8.21,1.28,1.3,-.35],
    [-7.29,169.36,7.08,1.49,1.57,-.62],[-7.86,165.29,6.61,1.8,1.96,-.83],[-8.19,160.51,6.37,2.05,2.14,-.96],
    [-8.82,155.34,5.85,2.53,2.13,-.86],[-8.63,150.52,6.68,2.86,2.17,-.34],[-9.6,145.88,8.37,3.18,2.18,-.29],
    [-10.66,141.3,11.16,3.12,2,-.61],[-12.51,136.34,14.28,2.92,1.64,-.76],[-13.79,131.34,15.69,2.72,1.21,-.88],
    [-14.16,126.37,15.8,2.21,.97,-.41],[-13.22,122.33,14.75,1.61,.76,-.3],[-11.11,117.29,13.14,.008,.008,-.23]
  ];
  const sideWave=[
    [-2.04,176.32,6.36,.1,.1,0],[-5.85,175.51,6.71,1.12,.97,-.18],[-8.5,171.46,5.27,1.54,1.35,-.38],
    [-9.56,166.5,4.31,1.72,1.85,-.73],[-10.18,161.42,3.36,1.53,2.09,-1.2],[-10.17,155.46,3.03,1.96,2.29,-1.08],
    [-10.76,150.35,4.47,2.23,2.38,-.69],[-11.49,145.42,6.75,2.56,2.13,-.57],[-13.42,140.86,9.21,2.32,1.61,-.61],
    [-14.71,135.31,11.96,1.91,1.6,-.75],[-15.21,129.64,13.44,1.29,.99,-.76],[-14.08,123.51,13.86,.77,.58,-.79],[-13.45,118.61,13.32,.008,.008,-.24]
  ];
  const tendrils=[
    [[-.58,174.01,8.02],[1.49,173.18,8.75],[3.81,171.84,8.67],[5.51,168.23,8.24],[6.47,164.4,7.67],[6.99,160.39,6.17],[6.71,156.92,5.38]],
    [[-.54,174,8.1],[2.29,173.34,8.56],[4.8,171.66,8.15],[6.69,168.42,6.81],[7.76,164.31,4.55],[7.71,159.84,3.03]],
    [[-.72,173.2,8.54],[-3.94,172.77,8.54],[-5.72,170.14,8.89],[-5.79,166.6,8.77],[-5.89,162.79,8.83],[-5.41,159.21,8.81]],
    [[-3.44,174.61,7.93],[-6.32,171.22,8.65],[-6.92,166.33,9.27],[-6.49,161.53,9.24],[-6.86,157.21,9.24],[-7.35,152.68,9.39],[-8.75,148.65,9.71]],
    [[7.91,168.31,3.62],[7.96,166.47,3.14],[7.93,163.44,2.35],[7.2,160.35,2.72],[7.06,157.43,2.89]]
  ];
  function groom(tuck){
    let seed=253;
    const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
    const positions=[],uv=[],flags=[],neighbors=[],solid=[],wisps=[];
    // Each column follows a fibre. Store its two neighbours for the posed
    // tangent, even on the wisps that are thinner than a screen pixel.
    function strip(cols,steps,at,span,kind,brightness,offset=0,width=0){
      const indices=width?wisps:solid;
      for(let i=0;i<=cols;i++)for(let j=0;j<=steps;j++){
        const u=i/cols,v=j/steps,p=at(u,v),id=positions.length/3;
        positions.push(p.x,p.y,p.z);uv.push(offset+u*span,v);
        flags.push(kind,brightness,(2*u-1)*width);
        neighbors.push(id-+(j>0),id+ +(j<steps));
        if(j&&i){const a=id-steps-2;indices.push(a,id-1,id,id,a+1,a)}
      }
    }
    for(const side of [-1,1]){
      const surface=curtain(side,tuck);
      const inner=(u,v)=>{
        const p=surface(u,v),t=smooth(.23,.6,v),tail=1-smooth(.8,1,v);
        p.x*=1-(.12+.24*t)*tail;
        p.z+=tail*mix(-p.z*.15,3.7*smooth(0,.5,u)-.45,t);
        p.y-=1.43*tail*(1-t);return p;
      };
      strip(152,92,surface,32,2,1,side*37);
      strip(76,92,inner,32,0,.48,side*37);
      strip(10,92,(u,v)=>{
        const p=surface(0,v).lerp(inner(0,v),u);
        p.z+=sin(u*PI)*smooth(.14,.46,v)*.59;return p;
      },3,0,.68,side*13);
      // Short new growth along the temples and a few crossing the part.
      for(let i=0;i<66;i++){
        const at=.046+.239*random(),len=.06+.106*random(),lift=random()*.19;
        strip(1,21,(_,v)=>{
          const t=at+len*v,p=surface(.014,t),d=sin(PI*v);
          p.x-=side*d*lift*.73;p.y-=d*(.119+lift);p.z+=d*(.14+lift);
          return p;
        },0,0,.83+random()*.31,random()*30,.009+random()*.015);
      }
      // Varied lengths fall cleanly away from the solid nape, so the lowest
      // edge is made of individual tips rather than a straight cut sheet.
      for(let i=0;i<29;i++){
        const u=.19+.806*(i+random())/29,dx=random()*1.83-.91,drop=2+6.2*random();
        const size=.41+random()*.49,phase=2*PI*random();
        const curve=Array.from({length:6},(_,j)=>{
          const t=j/5,p=surface(u,1-(.22+.07*cos(phase))*(1-t)),w=size*[.08,.81,1,.746,.414,.003][j];
          return [p.x+t*(dx+.81*sin(phase+3.2*t)),p.y-drop*t*t,p.z+.59-.86*sin(t*PI*.84)-.51*t,w,.39*w,0];
        });
        strip(12,23,lock(curve),3.4,0,.93+.11*random(),i);
      }
      // A softly broken ridge over the roots hides the hard edge of the shell.
      for(let i=0;i<135;i++){
        const u=random()**1.36,phase=random()*6.28,fly=random()**3;
        const to=.46+.54*random(),delta=random()*.04-.02;
        strip(1,54,(_,v)=>{
          const t=v*to,p=surface(u,t);
          p.x+=delta*11*sin(v*7+phase)*smooth(0,.24,v);
          const height=(.025+fly*.71+.085*sin(phase+v*18))*sin(PI*v)**.6;
          const theta=PI*(.33+u*.67);
          p.x+=side*height*sin(theta)*smooth(0,.25,t);p.y+=height*bell(t-.12,.18);
          p.z+=height*cos(theta)+.18*sin(phase+v*9)*smooth(.27,.71,t);return p;
        },0,0,.74+random()*.65,random()*65,.011+.014*random());
      }
    }
    if(!tuck)for(const [i,curve] of [overShoulder,sideWave].entries()){
      const shape=lock(curve);
      strip(80,106,shape,15,1,i?.85:1,13*i);
      for(let k=0;k<14;k++){
        const u=k/14,angle=2*PI*u,size=.29+.47*random(),toss=2.2*(random()-.5);
        const end=.896+.103*random(),fall=1.5+3.43*random();
        const points=Array.from({length:7},(_,j)=>{
          const t=j/6,v=.587+(end-.587)*t,p=shape(u+.032*sin(5*t+angle),v);
          const a=size*[.01,.54,.88,1,.75,.401,.004][j];
          const s=smooth(.18,1,t);
          return [p.x+s*(cos(angle)*1.67+toss),p.y-fall*s,p.z+s*sin(angle)*1.17,a,.66*a,-.24];
        });
        strip(12,31,lock(points),2.9,1,.86+.176*random(),k);
      }
      for(let j=0;j<97;j++){
        const start=random(),phase=random()*6.28,air=random()**3,d=.03+random()*.03;
        const to=.81+random()*.19;
        strip(1,72,(_,v)=>{
          const t=v*to,u=start+d*sin(v*8+phase),p=shape(u,t);
          // Keep the inside of the front wave clear of the cheekbone.
          const open=smooth(5.95,7.83,-p.x)+smooth(158,151,p.y);
          const lift=(.025+air*.43+.07*sin(phase+v*16))*min(1,open);
          const delta=p.clone().sub(shape(u+.5,t)).multiplyScalar(.5*lift);
          p.add(delta).addScaledVector(new V(sin(phase),-.72,cos(phase)),smooth(.72,1,v)*air*2.3);
          p.x-=max(0,p.x+6.53)*smooth(167,162,p.y)*smooth(153,157,p.y);
          return p;
        },0,1,.74+random()*.69,random()*45,.01+.015*random());
      }
    }
    for(const [k,line] of tendrils.entries())for(let i=0;i<(k===4?9:5);i++){
      if(tuck&&(k===2||k===3))continue;
      const phase=random()*PI*2,range=i<3?.052:.285*random()+.12,len=.56+.42*random();
      strip(1,44,(_,v)=>{
        const p=new V(...sample(line,v*len)),w=range*smooth(0,.34,v);
        p.x+=w*(sin(phase)+.41*sin(phase+v*7));p.z+=w*cos(phase);return p;
      },0,k===3?1:0,.76+random()*.48,random()*79,.006+random()*.008);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setAttribute('groom',new T.Float32BufferAttribute(flags,3));
    geo.setAttribute('position',new T.BufferAttribute(new Float32Array(positions.length),3));
    geo.setAttribute('flow',new T.BufferAttribute(new Float32Array(positions.length),3));
    geo.setIndex(solid.concat(wisps));
    geo.addGroup(0,solid.length,0);geo.addGroup(solid.length,wisps.length,1);
    return {geo,rest:new Float32Array(positions),neighbors:new Uint32Array(neighbors)};
  }

  function finish(fine){
    return new T.ShaderMaterial({side:T.DoubleSide,transparent:fine,depthWrite:!fine,forceSinglePass:true,
      uniforms:{pixel:{value:.035},rig:{value:new T.Vector4()},angles:{value:new T.Vector2()},
        lag:{value:new T.Vector4()},tone:{value:new T.Vector3(1,1,1)}},
      vertexShader:`attribute vec3 flow,groom,anchor;
        uniform vec4 rig,lag;uniform vec2 angles;
        mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
        uniform float pixel;
        varying vec3 N,F;
        varying vec2 chart;
        varying float brightness,coverage,scalp;
        void main(){
          // Only the roots track the skull rigidly. The free lengths relax
          // towards the shoulders, with separate mid-shaft and tip springs.
          float y=anchor.y,front=step(.5,groom.x)*(1.-step(1.5,groom.x));
          float root=smoothstep(144.,159.,y),tail=1.-smoothstep(116.,153.,y);
          float freeEnd=1.-smoothstep(136.,159.,y);
          float wave=.87+.13*sin(.37*anchor.x+.19*anchor.z+.12*y);
          vec2 delay=mix(lag.xy,lag.zw,tail)*wave;
          float yaw=angles.x*root-delay.x*freeEnd*.29;
          float pitch=angles.y*smoothstep(150.,160.,y);
          vec3 q=position,n=normal,f=flow;
          q.x-=39.*rig.z;q.y+=rig.z*q.x-rig.x;
          // Undo the neutral turn before nodding around the skull base.
          q.xz=rot(rig.w*root)*q.xz;
          q.yz=rot(pitch)*q.yz;
          q.xz=rot(-rig.w*root-yaw)*q.xz;
          q.x+=delay.x*(2.6+4.4*tail)*freeEnd*(1.-2.*front);
          q.z+=delay.y*(3.+4.*tail)*freeEnd;
          q.y+=rig.x-rig.z*q.x+freeEnd*tail*dot(delay,delay)*.93;
          q.x+=39.*rig.z;
          n.yz=rot(pitch)*n.yz;f.yz=rot(pitch)*f.yz;
          n.xz=rot(-yaw)*n.xz;f.xz=rot(-yaw)*f.xz;
          N=normalMatrix*n; F=normalMatrix*f;chart=uv;brightness=groom.y;
          vec4 p=modelViewMatrix*vec4(q,1.);
          coverage=1.;scalp=step(1.5,groom.x);
          if(groom.z!=0.){
            float w=abs(groom.z)*smoothstep(0.,.14,uv.y)*(1.-smoothstep(.54,1.,uv.y));
            float r=max(w,.54*pixel);
            coverage=min(.85,.78*w/r);
            p.xy+=vec2(-F.y,F.x)*sign(groom.z)*r/max(.0001,length(F.xy));
            N=vec3(0.,0.,1.);
          }
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`uniform vec3 tone;varying vec3 N,F;varying vec2 chart;varying float brightness,coverage,scalp;
        float hash(float x){return fract(sin(mod(x,1721.0)*73.137)*2772.113);}
        float noise(float x){float i=floor(x),t=fract(x);return mix(hash(i),hash(i+1.),t*t*(3.-2.*t));}
        float band(float d,float w){return exp(-d*d/(w*w));}
        void main(){
          vec3 n=normalize(N);if(n.z<0.)n=-n;
          vec3 t=normalize(F);
          float u=chart.x,v=chart.y;
          float a=noise(u*.89),bend=sin(21.*v+4.*a);
          u+=.053*bend+.032*sin(37.*v+.91*u);
          float dx=fwidth(u);
          float clump=noise(u*2.64),lock=noise(5.4*u);
          float fibre=mix(noise(27.*u),.5,smoothstep(.018,.092,dx));
          float thin=mix(noise(59.*u),.5,smoothstep(.008,.038,dx));
          float l=.54+.28*a+.23*clump+.24*lock+.41*(fibre-.5)+.26*(thin-.5);
          vec3 key=normalize(vec3(-.59,.57,.74));
          vec3 h=normalize(key+vec3(0.,0.,1.));
          float lambert=.37+.63*max(0.,dot(n,key));
          float tilt=.14*(a-.5)+.08*(lock-.5)+.088*(fibre-.5)+.021*bend;
          float d=dot(t,h)+tilt;
          float glint=(.059*band(d+.064,.34)+.124*band(d+.035,.14))*lambert;
          float opposite=dot(t,normalize(vec3(.77,.29,.95)))+tilt;
          glint+=.087*band(opposite-.083,.23)*smoothstep(-.14,.95,n.x);
          vec3 color=vec3(.042,.036,.045)+vec3(.084,.079,.086)*lambert*l;
          color*=tone;
          color+=vec3(.91,.913,1.)*glint*l*l;
          color+=vec3(.084,.068,.069)*pow(1.-n.z,3.)*l;
          color*=brightness*(.63+.45*l)*(.68+.32*smoothstep(.0,.12,v));
          // A narrow, irregular root line rather than a hard centre seam.
          float part=scalp*(1.-smoothstep(20.,30.,abs(chart.x)-37.));
          float split=.0023+.0046*noise(9.6*u)+.0018*noise(u*21.);
          color+=part*vec3(.402,.273,.208)*band(v,split)*(.42+.43*fibre);
          if(coverage<1.)color*=.83;
          gl_FragColor=vec4(color,coverage);
        }`});
  }
  function create(tuck=false){
    const {geo,rest,neighbors}=groom(tuck),mesh=new T.Mesh(geo,[finish(false),finish(true)]);
    mesh.name=tuck?'Veloura · 双侧挽发':'Veloura · 偏分长发';
    geo.setAttribute('anchor',new T.BufferAttribute(rest,3));
    mesh.frustumCulled=false;
    mesh.onBeforeRender=(renderer,scene,camera)=>{
      for(const m of mesh.material)m.uniforms.pixel.value=(camera.top-camera.bottom)/renderer.domElement.height;
    };
    const {position,flow,groom:flags}=geo.attributes;
    const out=position.array;
    function fit(frame,state){
      const {head,neck,tilt,swing,turn}=frame;
      for(const mat of mesh.material)mat.uniforms.rig.value.set(neck+5*head,head,tilt,turn);
      const bulk=(state.full-50)*.02,bust=(state.bust-50)*.02,rib=(state.chest-50)*.02;
      for(let i=0;i<rest.length;i+=3){
        const x=rest[i],y=rest[i+1],z=rest[i+2],front=flags.array[i]===1;
        const crown=smooth(142,158,y),settle=smooth(144,front?164:159,y);
        const scale=mix(1+.105*bulk,head,crown),angle=mix(-swing,turn,settle);
        let X=x*scale,Z=z*scale;
        // The free ends continue forward below the fullest part of the torso,
        // particularly on short, full figures. Do not curl them back into it.
        const weight=smooth(148,130,y)*(.47+.53*smooth(112,127,y));
        if(front)Z+=weight*((bust>0?6.46:3.93)*bust+1.37*rib+max(bulk,0)*1.13);
        else Z-=(1-crown)*(.92*bulk+.73*rib);
        const dx=cos(angle)*X+sin(angle)*Z;
        out[i]=dx+39*tilt;out[i+1]=neck+(y-154)*mix(1,head,crown)-tilt*dx;
        out[i+2]=cos(angle)*Z-sin(angle)*X;
      }
      for(let i=0,j=0;i<out.length;i+=3,j+=2){
        const a=3*neighbors[j],b=3*neighbors[j+1];
        for(let k=0;k<3;k++)flow.array[i+k]=out[b+k]-out[a+k];
      }
      flow.needsUpdate=position.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
    }
    function move(turn,nod,mid,tip,strength){
      for(const {uniforms:u} of mesh.material){
        u.angles.value.set(turn,nod);
        u.lag.value.set(mid[0],mid[1],tip[0],tip[1]).multiplyScalar(strength);
      }
    }
    function color(hex){
      const rgb=hex.slice(1).match(/../g).map(c=>parseInt(c,16));
      for(const mat of mesh.material)mat.uniforms.tone.value.set(rgb[0]/28,rgb[1]/25,rgb[2]/30);
    }
    return {mesh,fit,move,color};
  }
  return {create};
})();
