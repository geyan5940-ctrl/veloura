// Cut garment panels once in the neutral pose. Only the support indices and
// interpolation weights refer to the figure; every piece owns its own mesh.
window.AtelierWardrobe=(()=>{
  const T=THREE,{abs,max,min,sin,cos,exp,sqrt}=Math;
  const smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
  const bell=(d,w)=>exp(-(d*d)/(w*w));
  const mix=(a,b,t)=>a+(b-a)*t;
  // The four pieces have separate fabric, cut, lining and binding controls.
  const collections={inner:['蔷薇蕾丝','运动棉感','罗纹背心','抹胸薄纱','细带三角','高腰塑形'],outer:['短袖套装','长袖骑行','撞色背心','长袖卫衣','吊带连衣裙','开襟短外套']};
  const patterns=[

    // Sweetheart neckline and back band, continuous narrow shoulder straps.
    [ (x,y,z,arm)=>{
        const front=smooth(-3,5,z),strap=.81-abs(x-10.43+.38*bell(y-138,3.7));
        const cup=129.3+7.8*bell(x-9.14,5.99)+1.02*bell(x-10.3,1.56);
        const upper=mix(128.9+1.1*bell(x-10,3),cup,front);
        const scallop=.15*cos(3.34*x+.56*z);
        return min(149-y,y-122.43-.51*bell(x,3.55)+scallop,max(upper+scallop-y,strap),(.21-arm)*10);
      },
      (x,y,z,arm)=>min(98.05+.011*x*x-y+.19*cos(3*x+z),y-82.46-(.201+.225*smooth(-6,7,z))*x-.012*x*x+.15*sin(3.1*x+z),4-13*arm) ],
    [ (x,y,z,arm)=>{
        const neck=mix(133.4,134.8,smooth(-3,4,z))+.045*x*x;
        const strap=1.32-abs(x-10.55-.12*sin(.32*y));
        return min(149-y,y-121.47,max(min(neck-y,135.1-y+.78*(14-x)),strap),(.29-arm)*10);
      },
      (x,y,z,arm)=>min(101.3+.006*x*x-y,y-82.71-(.054+.285*smooth(-6,7,z))*x-.008*x*x,4-13*arm) ],
    [ (x,y,z,arm)=>min(148.8-y,y-118.94,137.6+.049*x*x-y,136.75+.94*(14.8-x)-y+.35*max(0,y-139),(.25-arm)*10),
      (x,y,z,arm)=>min(102.7+.002*x*x-y,y-81.34-.18*abs(x-8.9),4-13*arm) ],
    [ (x,y,z,arm)=>min(141.5-y,y-127.0+.6*bell(x,4.0),12.9-abs(x),(.28-arm)*10),
      (x,y,z,arm)=>min(99.0+.010*x*x-y,y-83.0-(.18+.2*smooth(-6,7,z))*abs(x)-.010*x*x,4-13*arm) ],
    [ (x,y,z,arm)=>min(149-y,y-124.6,10.6-abs(x),max(129.0+.55*abs(x)-y,.6-abs(x-10.35-.12*sin(.3*y))),(.26-arm)*10),
      (x,y,z,arm)=>min(99.5+.012*x*x-y,y-84.5-.8*abs(x)+.03*x*x,4-13*arm) ],
    [ (x,y,z,arm)=>min(148.5-y,y-127.5+.3*bell(x,4),max(136.5+.03*x*x-y,1.05-abs(x-10.4-.1*sin(.32*y))),(.27-arm)*10),
      (x,y,z,arm)=>min(108.0+.005*x*x-y,y-83.5-.14*abs(x)-.006*x*x,4-13*arm) ],
    [ (x,y,z,arm)=>{
        const neck=mix(146.4+.033*x*x,137.9+.078*x*x,smooth(-4,4,z));
        const hem=mix(115.1+.007*x*x,133.78+.282*(x-20),smooth(.08,.84,arm));
        return min(y-hem,(neck-y)/sqrt(1+.018*x*x));
      },
      (x,y,z,arm)=>min(104.3+.009*x*x-y,y-79.5+.085*(x-10),6-20*arm) ],
    [ (x,y,z,arm)=>min(151-y,y-mix(108.4+.009*x*x,92.5,smooth(.12,.87,arm)),145.1+.084*x*x-y),
      (x,y,z,arm)=>min(106.4+.005*x*x-y,y-64.6+.065*(x-10),6-20*arm) ],
    [ (x,y,z,arm)=>min(149-y,y-113.4-.012*x*x,138.76+.67*x-y,139.1+1.38*(15.4-x)-y,(.38-arm)*10),
      (x,y,z,arm)=>min(106.1+.007*x*x-y,y-74.7+.39*(x-10),6-20*arm) ],
    [ (x,y,z,arm)=>{const neck=mix(146.2+.03*x*x,138.8+.07*x*x,smooth(-4,4,z));
        const hem=mix(110.5+.006*x*x,96.5,smooth(.08,.84,arm));
        return min(y-hem,(neck-y)/sqrt(1+.018*x*x))},
      (x,y,z,arm)=>min(104.3+.009*x*x-y,y-79.5+.085*(x-10),6-20*arm) ],
    [ (x,y,z,arm)=>{const neck=132.0+.06*x*x;
        const strap=.68-abs(x-10.2-.1*sin(.3*y));
        return min(141.4-y,y-99.6,max(neck-y,strap),(.3-arm)*10)},
      (x,y,z,arm)=>min(100.5+.008*x*x-y,y-70.0+.05*(x-10),6-20*arm) ],
    [ (x,y,z,arm)=>min(149.8-y,y-110.5,145.6+.05*x*x-y+.25*abs(x),(.88-arm)*10,z>0?abs(x)-2.7+.04*(y-136):99),
      (x,y,z,arm)=>min(106.4+.005*x*x-y,y-64.6+.065*(x-10),6-20*arm) ]
  ];
  function styleFor(i,choice){
    const upper=i%2===0,inset=i<2,group=inset?'inner':'outer';
    const color=['braColor','briefColor','shirtColor','shortColor'][i];
    return {name:collections[group][choice]+(upper?' · 上装':' · 下装'),upper,inset,choice,color,
      thickness:[.095,.086,.131,.143][i],cut:patterns[choice+(inset?0:collections.inner.length)][i%2]};
  }
  function cutPanels(body,style){
    const {dermis:r}=body.attributes,idx=body.index.array;
    const nodes=[],tris=[],lookup=new Map(),edges=new Map(),n=r.count;
    const id=(a,b)=>a*n+b;
    const raw=new Float32Array(n);
    for(let i=0;i<n;i++)raw[i]=style.cut(abs(r.getX(i)),r.getY(i),r.getZ(i),r.getW(i));
    function point(a,b=a){
      if(a>b)[a,b]=[b,a];
      const key=id(a,b);
      if(lookup.has(key))return lookup.get(key);
      const f=a===b?0:raw[a]/(raw[a]-raw[b]);
      const [x,y,z,arm]=[0,1,2,3].map(k=>mix(r.array[4*a+k],r.array[4*b+k],f));
      const d=a===b?raw[a]:0;
      const u=abs(x),front=smooth(1,8,z),loose=1-smooth(.2,.92,arm);
      // The elastic layer is close-fitting. Jersey spans the sternum, folds
      // below the ribcage and flares away from the body at its free edges.
      let lift=style.inset?.235:.652;
      if(style.upper){
        const bridge=bell(x,3.78)*bell(y-129.6,4.35)*front;
        lift+=style.inset?.37*bridge:1.39*bridge;
        if(!style.inset){
          const fold=y+.21*u+.38*sin(x*.46+z*.26);
          const ripple=.093*sin(fold*3.03)+.043*cos(fold*5.14+.31*z);
          lift+=loose*((.59+ripple)*bell(y-119,4.57)+.136*bell(d,.62));
          lift+=.198*arm+.088*sin(x*2.04+z*.2)*arm;
        }
      }else{
        const back=smooth(-3,-9,z),gap=bell(x,3.43)*bell(y-90.76,5.36);
        lift+=gap*(style.inset?.372:.965)*(1+back*.71);
        if(!style.inset)lift+=.208*bell(y-81.3,3.77)+.056*sin(y*1.88+x*.51)*bell(y-95,4.51);
      }
      const i=nodes.length;lookup.set(key,i);nodes.push({a,b,f,x,y,z,d,lift,neighbors:[]});return i;
    }
    for(let k=style.upper?body.groups[2].start:0;k<idx.length;k+=3){
      if(raw[idx[k]]<0&&raw[idx[k+1]]<0&&raw[idx[k+2]]<0)continue;
      const poly=[];
      for(let j=0;j<3;j++){
        const a=idx[k+j],b=idx[k+(j+1)%3];
        if(raw[a]>=0)poly.push(point(a));
        if((raw[a]>=0)!==(raw[b]>=0))poly.push(point(a,b));
      }
      for(let j=2;j<poly.length;j++)tris.push(poly[0],poly[j-1],poly[j]);
      poly.forEach((a,j)=>{
        const b=poly[(j+1)%poly.length];
        nodes[a].neighbors.push(b);
        if(!edges.delete(id(b,a)))edges.set(id(a,b),[a,b]);
      });
    }
    const count=nodes.length,faces=tris.slice();
    // Separate return faces and narrow walls along the cut contours.
    for(let i=0;i<tris.length;i+=3)faces.push(count+tris[i],count+tris[i+2],count+tris[i+1]);
    for(const [a,b] of edges.values())faces.push(b,a,a+count,a+count,b+count,b);
    return {nodes,faces,count,style};
  }
  function fabric(style,lace){
    return new T.ShaderMaterial({
      uniforms:{lace,tint:{value:new T.Vector3()},trim:{value:new T.Vector3()},cut:{value:style.choice},lining:{value:+style.inset},top:{value:+style.upper}},
      vertexShader:`attribute vec4 pattern;varying vec3 N;varying vec4 cloth;
        void main(){N=normalMatrix*normal;cloth=pattern;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec3 N;varying vec4 cloth;uniform vec3 tint,trim;uniform float lining,top,cut;uniform sampler2D lace;
        float sq(float x){return x*x;}
        float g(float d,float w){return exp(-sq(d/w));}
        float hash(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
        void main(){
          vec3 n=normalize(N),p=cloth.xyz;float d=abs(cloth.w)-.01;
          vec2 uv=vec2(p.x+.53*p.z,p.y-.21*p.z);
          float w=clamp(fwidth(d),.016,.4);
          float weave=.02*(hash(floor(uv*22.))-.5);
          float border=mix(1.06,.64,top)+.26*lining;
          float seam=1.-smoothstep(.02,.062+w,abs(d-border));
          float stitch=.67+.33*sin(31.*uv.x+17.*uv.y);
          float band=1.-smoothstep(border-.05,border+.05,d);
          float waist=mix(104.3+.009*sq(p.x),101.3+.006*sq(p.x),lining);
          float elastic=(1.-top)*g(waist-p.y-3.59,.09);
          float key=dot(n,normalize(vec3(.54,.56,.83)));
          float light=.626+.348*smoothstep(-.72,.98,key)+.066*max(n.z,0.);
          light+=.084*pow(1.-clamp(n.z,0.,1.),3.)+weave;
          light+=.044*band-.115*stitch*seam-.12*elastic-.07*g(d,.088);
          light*=mix(.705,1.,smoothstep(-.01,.01,cloth.w));
          vec3 dye=tint;
          float spec=pow(max(0.,dot(n,normalize(vec3(.35,.15,1.)))),23.);
          if(lining>.5&&cut<.5){
            // Lay the rose repeat in rest space so it stays on the fabric
            // through pose changes. Embroidery is raised over a solid lining.
            vec2 chart=vec2(p.x+.21*p.z,p.y+.12*abs(p.x)-.08*p.z);
            vec2 tile=chart/7.6;
            float flower=texture2D(lace,vec2(tile.x,fract(tile.y))).a;
            float threads=sin(14.*chart.x+19.*chart.y)*sin(14.*chart.x-19.*chart.y);
            float threadAA=1.-smoothstep(.025,.165,fwidth(chart.y));
            float point=.5+.5*cos(3.61*chart.x+1.44*chart.y);
            float festoon=g(d-.37-.24*point,.099)+.65*g(d-.83-.21*point,.063);
            float edge=1.-smoothstep(.08,.22+w,d);
            float trimMask=clamp(.76*flower+festoon+.82*edge,0.,1.);
            dye=mix(tint,trim,trimMask);
            light+=.075*threads*threadAA+.13*flower+.072*spec;
            light+=.049*clamp((dFdy(flower)-dFdx(flower))*2.,-1.,1.);
          }else if(cut>1.5){
            float rib=cos(14.*uv.x+.24*uv.y)*(1.-smoothstep(.04,.24,fwidth(uv.x)));
            float panel=top>.5?abs(p.x)-12.+.017*sq(p.y-129.):abs(p.x)-15.+.014*sq(p.y-91.);
            float accent=lining>.5?.21*band:.48*smoothstep(-.06,.06,panel)+.24*band;
            dye=mix(tint,trim,accent);light+=.045*rib;
          }else if(lining<.5&&cut>.5){
            float piping=g(abs(p.x)-.115,.068)*top*smoothstep(3.,6.,p.z);
            dye=mix(tint,trim,.66*piping+.18*band);light+=.064*spec;
          }
          gl_FragColor=vec4(dye*light,1.);
        }`});
  }
  function panel({nodes,count,faces,style,material}){
    const geo=new T.BufferGeometry();
    const positions=new Float32Array(6*count),pattern=new Float32Array(8*count);
    const pos=new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);
    geo.setAttribute('position',pos);geo.setAttribute('pattern',new T.BufferAttribute(pattern,4));geo.setIndex(faces);
    nodes.forEach(({x,y,z,d},i)=>{
      pattern.set([x,y,z,d+.01],4*i);pattern.set([x,y,z,-d-.01],4*(i+count));
    });
    const mesh=new T.Mesh(geo,material);mesh.name=style.name;
    const base=new Float32Array(3*count),dir=new Float32Array(3*count),next=new Float32Array(3*count);
    function fit({position,normal}){
      const p=position.array,n=normal.array;
      for(let i=0;i<count;i++){
        const {a,b,f,lift}=nodes[i];
        for(let c=0;c<3;c++){
          const j=3*i+c;
          base[j]=mix(p[3*a+c],p[3*b+c],f);dir[j]=mix(n[3*a+c],n[3*b+c],f);
          positions[j]=base[j]+dir[j]*lift;
        }
      }
      // Relax in the tangent plane, keeping positive normal clearance. This
      // lets cloth span hollows instead of copying every contour of the body.
      for(let pass=0;pass<(style.inset?2:6);pass++){
        for(let i=0;i<count;i++){
          const {neighbors:list,d,lift}=nodes[i],j=i*3;
          const amount=d===0?.08:.44;
          let gap=lift;
          for(let c=0;c<3;c++){
            let avg=0;for(const h of list)avg+=positions[h*3+c];
            next[j+c]=mix(positions[j+c],avg/list.length,amount);
            gap-=(next[j+c]-base[j+c])*dir[j+c];
          }
          if(gap>0)for(let c=0;c<3;c++)next[j+c]+=gap*dir[j+c];
        }
        positions.set(next);
      }
      for(let i=0;i<3*count;i++)positions[i+3*count]=positions[i]-style.thickness*dir[i];
      pos.needsUpdate=true;geo.computeVertexNormals();geo.boundingSphere=null;
    }
    return {mesh,fit,style};
  }
  const templates=new Map();
  function attach(figure,state){
    const geo=figure.geometry,lace=figure.material[0].uniforms.lace;
    const pieces=[];
    function update(){for(const piece of pieces)piece.fit(geo.attributes)}
    function dye(uniform,hex){
      if(uniform.hex===hex)return;
      uniform.hex=hex;uniform.value.fromArray(hex.slice(1).match(/../g).map(c=>parseInt(c,16)/255));
    }
    function dress(s){
      for(let i=0;i<4;i++){
        const choice=i<2?s.inner:s.outer;
        if(pieces[i]?.style.choice!==choice){
          const style=styleFor(i,choice),key=style.name;
          if(!templates.has(key))templates.set(key,{...cutPanels(geo,style),material:fabric(style,lace)});
          if(pieces[i]){figure.remove(pieces[i].mesh);pieces[i].mesh.geometry.dispose()}
          const next=pieces[i]=panel(templates.get(key));
          figure.add(next.mesh);next.fit(geo.attributes);
        }
        const {mesh,style}=pieces[i],u=mesh.material.uniforms;
        dye(u.tint,s[style.color]);dye(u.trim,s.laceColor);
      }
    }
    dress(state);
    function show(mode){
      const split=mode==='split',span=53*max(1,geo.userData.hipWidth);
      for(const mat of figure.material)mat.visible=!split;
      for(const child of figure.children){
        const i=pieces.findIndex(p=>p.mesh===child);
        child.visible=split||(i<0?mode==='tape':i<2?mode==='inner':mode==='outfit');
        child.position.x=split?(i<0?span:i<2?0:-span):0;
        if(child.name==='gem'||child.name==='bezel')child.visible=false;
      }
    }
    return {update,show,dress};
  }
  return {attach,collections};
})();
