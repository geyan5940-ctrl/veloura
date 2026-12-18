// Surface attachments on the adult dress form. Bind once to the welded cage:
// no screen-space decals, nor hard-coded offsets in the posed world frame.
window.AtelierDetails=(()=>{
  const T=THREE,V=T.Vector3,{abs,min,max,sqrt,PI,cos,sin}=Math;
  const smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t)};
  function hipChart(r,i){
    const v=(r.getY(i)+r.getZ(i)-97.25)*.75;
    return [r.getX(i)*(1+1.27*smooth((-v-.64)/5.8)),v];
  }
  // The two strips share the same centre on each side. Cross in the rest
  // chart, before torso scaling, shoulder rotation and pose offsets.
  function chestChart(side,layer){
    return (r,i)=>{
      const x=(r.getX(i)-side*7.87)*1.04,y=(r.getY(i)-129.76)*1.07;
      return [(x-layer*y)*Math.SQRT1_2,(layer*x+y)*Math.SQRT1_2];
    };
  }
  // Clip each original triangle against a rounded strip in an oblique chart.
  // Carry barycentrics through the clip so the strip follows the skin exactly,
  // even where it curves underneath and the front projection folds over.
  function strip(geo,half,span,corner,chart,layer=0){
    const r=geo.attributes.rest,idx=geo.index.array,points=[],faces=[],uv=[];
    const rim=[],ids=new Map();
    for(let k=0;k<4;k++)for(let s=0;s<=8;s++){
      const a=(k+s/8)*PI/2;
      rim.push([(k===0||k===3?1:-1)*(half-corner)+corner*cos(a),
        (k<2?1:-1)*(span-corner)+corner*sin(a)]);
    }
    for(let k=geo.groups[2].start;k<idx.length;k+=3){
      const i=idx[k];
      if(r.getZ(i)<1)continue;
      if(layer?abs(r.getY(i)-130)>6||abs(r.getX(i))>13:
         abs(r.getX(i))>4||r.getY(i)<80||r.getY(i)>97)continue;
      const tri=[i,idx[k+1],idx[k+2]];
      let poly=tri.map((j,b)=>[...chart(r,j),+(b===0),+(b===1),+(b===2)]);
      for(let j=0;j<rim.length&&poly.length;j++){
        const [x,y]=rim[j],[u,v]=rim[(j+1)%rim.length];
        const side=p=>(u-x)*(p[1]-y)-(v-y)*(p[0]-x),out=[];
        let a=poly.at(-1),da=side(a);
        for(const b of poly){
          const db=side(b);
          if((da>=0)!==(db>=0))out.push(a.map((val,m)=>val+(b[m]-val)*da/(da-db)));
          if(db>=0)out.push(b);
          a=b;da=db;
        }
        poly=out;
      }
      if(poly.length<3)continue;
      const f=poly.map(([x,y,...weights])=>{
        const key=x.toFixed(6)+':'+y.toFixed(6);
        if(!ids.has(key)){
          ids.set(key,points.length);
          const cushion=smooth((.76-abs(x)/half)/.18)*smooth((.465-abs(y)/span)/.083);
          // Ease the top tape over the lower one, returning both tips to skin.
          const overlap=layer===1?.077*smooth((2.33-abs(y))/.96):0;
          const lift=.038+(layer?.021:.071)*cushion+overlap;
          points.push({tri,weights,lift});uv.push(.5+x/(2*half),.5+y/(2*span));
        }
        return ids.get(key);
      });
      for(let j=2;j<f.length;j++)faces.push(f[0],f[j-1],f[j]);
    }
    return {points,faces,uv};
  }
  function bind(geo){
    const r=geo.attributes.rest,near=[];
    let anchor,best=Infinity;
    for(let i=0;i<r.count;i++){
      if(abs(r.getX(i))>5||abs(r.getY(i)-88.7)>6||r.getZ(i)>-4)continue;
      near.push(i);
      const d=r.getX(i)**2+(r.getY(i)-88.7)**2+(r.getZ(i)+9.15)**2;
      if(d<best){best=d;anchor=i}
    }
    const tapes={Bandage:strip(geo,2.04,6,1.06,hipChart)};
    for(const side of [-1,1])for(const layer of [-1,1]){
      const name='Chest'+(side>0?'L':'R')+(layer>0?'Top':'Base');
      tapes[name]=strip(geo,1.31,4.03,.66,chestChart(side,layer),layer);
    }
    return {tapes,near,anchor};
  }
  function dressing({position,normal},{points,faces,uv}){
    const geo=new T.BufferGeometry();
    for(const attr of ['position','normal'])geo.setAttribute(attr,new T.BufferAttribute(new Float32Array(points.length*3),3).setUsage(T.DynamicDrawUsage));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(faces);
    refit({position,normal},points,geo);
    return geo;
  }
  // Reuse the clipped triangles and their barycentric coordinates in motion.
  const p=new V(),n=new V(),v=new V();
  function refit({position,normal},points,geo){
    const {position:pos,normal:norm}=geo.attributes;
    for(let i=0;i<points.length;i++){
      const {tri,weights,lift}=points[i];
      p.setScalar(0);n.setScalar(0);
      for(let j=0;j<3;j++){
        p.addScaledVector(v.fromBufferAttribute(position,tri[j]),weights[j]);
        n.addScaledVector(v.fromBufferAttribute(normal,tri[j]),weights[j]);
      }
      n.normalize();p.addScaledVector(n,lift);
      pos.setXYZ(i,p.x,p.y,p.z);norm.setXYZ(i,n.x,n.y,n.z);
    }
    pos.needsUpdate=norm.needsUpdate=true;
    geo.boundingSphere=null;
  }
  function weave(cross=false){
    const canvas=document.createElement('canvas');canvas.width=408;canvas.height=1200;
    const c=canvas.getContext('2d');
    function box(x,y,w,h,r,fill){
      c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
    }
    c.fillStyle='#b87759';c.fillRect(0,0,408,1200);
    box(3,3,402,1194,103,'#ffddbc');box(7,8,394,1185,99,'#e6b48c');
    for(let i=0;i<1200;i+=6){c.fillStyle='#fff3d82f';c.fillRect(0,i,408,2)}
    for(let i=0;i<408;i+=5){c.fillStyle='#96402c13';c.fillRect(i,0,2,1200)}
    for(let row=0;row<25;row++)for(let j=0;j<9;j++){
      const x=36+42*j,y=48+46*row;
      if((row===0||row===24)&&(j===0||j===8))continue;
      box(x-7,y-6,14,16,7,'#ffe1bb');box(x-7,y-7,14,13,6,'#ab704c');box(x-6,y-4,12,10,5,'#c08864');
    }
    if(cross){
      // A same-colour centre panel reads as a woven square at the crossing.
      box(8,389,392,422,9,'#cc9473');box(9,396,390,408,7,'#f3c69e');
      box(10,402,388,396,5,'#eabd97');
      for(let j=12;j<398;j+=7){c.fillStyle='#b67c5733';c.fillRect(j,399,2,402)}
      for(let j=406;j<798;j+=6){c.fillStyle='#fff2cf4a';c.fillRect(10,j,388,2)}
      for(const y of [379,820])for(let x=16;x<392;x+=10){
        c.fillStyle='#9d67487f';c.fillRect(x,y,5,3);
      }
    }else{
    box(42,311,324,583,51,'#d19b75');box(45,311,318,577,49,'#ffe5c6');
    box(53,320,302,558,41,'#efc8a5');box(62,329,284,540,35,'#f5d5b2');
    c.save();c.clip();c.translate(204,600);c.rotate(PI/4);
    for(let i=-330;i<330;i+=8){
      c.fillStyle='#fff6e85c';c.fillRect(i,-330,3,660);
      c.fillStyle='#bd876536';c.fillRect(-330,i,660,2);
    }
    c.restore();
    }
    const map=new T.CanvasTexture(canvas);map.anisotropy=4;return map;
  }
  // The exposed collar and faceted cap seat on a local tangent frame. Fit the
  // shoulder against nearby vertices so changing body size cannot bury the rim.
  function cap({position:p,normal:n},{anchor,near},scale){
    const origin=new V().fromBufferAttribute(p,anchor),out=new V().fromBufferAttribute(n,anchor);
    out.y*=.53;out.normalize();
    const side=new V(0,1,0).cross(out).normalize(),up=out.clone().cross(side);
    const frame=new T.Matrix4().makeBasis(side,up,out).setPosition(origin),v=new V();
    const radius=1.64*scale;
    let seat=.62;
    for(const i of near){
      v.fromBufferAttribute(p,i).sub(origin);
      const d=v.dot(out),r=sqrt(max(0,v.lengthSq()-d*d));
      // Continuous falloff avoids a snap when a vertex leaves the footprint.
      seat=max(seat,d-.44*max(0,1-r/radius)-2.4*max(0,r-radius-.16));
    }
    function lathe(points,count){
      return new T.LatheGeometry(points.map(([r,z])=>new T.Vector2(radius*r,seat+scale*z)),count)
        .rotateX(PI/2).applyMatrix4(frame);
    }
    const bezel=lathe([[.29,-(seat+.5)/scale],[.31,-.53],[.49,-.29],[.82,-.18],[.93,-.11],
      [.989,-.04],[1,.066],[.98,.14],[.924,.213],[.87,.22],[.818,.175],[.8,.126],[.76,.126]],64);
    const stone=lathe([[.789,.11],[.8,.21],[.59,.438],[.446,.51],[0,.51]],12);
    // One triangle instead of a collapsed quad at the tip of each sector.
    const indices=stone.index.array;
    stone.setIndex(Array.from(indices).filter((_,i)=>i%24<21));
    const gem=stone.toNonIndexed();
    gem.computeVertexNormals();
    return {bezel,gem};
  }
  let binding,materials;
  function build(geo){
    binding??=bind(geo);
    const scale=1+.44*(geo.userData.hipWidth-1);
    const parts={};
    for(const [name,tape] of Object.entries(binding.tapes))parts[name]=dressing(geo.attributes,tape);
    return {...parts,...cap(geo.attributes,binding,scale)};
  }
  function finishes(){
    const vertexShader=`varying vec3 N; varying vec2 tex;
      void main(){N=normalMatrix*normal;tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
    const paper=(cloth,under=false)=>new T.ShaderMaterial({vertexShader,uniforms:{cloth:{value:cloth}},defines:under?{UNDER:1}:{},
      fragmentShader:`varying vec3 N;varying vec2 tex;uniform sampler2D cloth;
        void main(){vec3 n=normalize(N);float light=dot(n,normalize(vec3(-.59,.47,.73)));
          vec3 base=texture2D(cloth,tex).rgb;
          #ifdef UNDER
            float seam=abs(tex.y-.5)-.163;
            base*=1.-.19*(1.-smoothstep(-.007,.039,seam));
          #endif
          gl_FragColor=vec4(base*mix(vec3(.75,.59,.63),vec3(1.08,1.06,1.04),smoothstep(-.5,.95,light)),1.);}`});
    const jewel=gem=>new T.ShaderMaterial({vertexShader,defines:gem?{GEM:1}:{},
      fragmentShader:`varying vec3 N;varying vec2 tex;
        void main(){vec3 n=normalize(N),r=reflect(vec3(0.,0.,-1.),n);
          float band=.5+.5*cos(8.*r.y-3.*r.x);
          float softbox=smoothstep(.69,.77,abs(.73*r.x+.69*r.y));
          float sparkle=pow(max(0.,dot(r,normalize(vec3(-.51,.57,.65)))),38.);
          #ifdef GEM
            float a=floor(tex.x*12.);
            float cut=fract(sin(a*67.13+floor(tex.y*4.)*23.)*125.63);
            vec3 color=mix(vec3(.28,.027,.145),vec3(.96,.39,.54),cut*.59+.34*band);
            color+=vec3(.62,.4,.39)*(softbox*.54+sparkle)+.15*max(0.,r.y);
          #else
            vec3 color=mix(vec3(.3,.14,.13),vec3(1.,.86,.7),band*.83+.14);
            color=mix(color,vec3(1.,.96,.91),softbox*.9)+sparkle;
          #endif
          gl_FragColor=vec4(color,1.);}`});
    const cross=weave(true),tape=paper(cross),under=paper(cross,true);
    return {Bandage:paper(weave()),ChestLTop:tape,ChestRTop:tape,ChestLBase:under,ChestRBase:under,
      bezel:jewel(false),gem:jewel(true)};
  }
  function attach(figure){
    materials??=finishes();
    for(const [name,geometry] of Object.entries(build(figure.geometry))){
      const mesh=new T.Mesh(geometry,materials[name]);mesh.name=name;figure.add(mesh);
    }
  }
  function update(figure){
    for(const mesh of figure.children){
      const tape=binding.tapes[mesh.name];
      if(tape)refit(figure.geometry.attributes,tape.points,mesh.geometry);
    }
  }
  return {build,attach,update};
})();
