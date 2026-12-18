// Cross sections for an adult lower limb. Units are centimetres. Front and
// rear landmarks travel independently around the heel and onto the instep.
window.AtelierShape = (() => {
  const T=THREE, pi=Math.PI, {sin,cos,sqrt,exp,abs,max,min}=Math;
  const mix=(a,b,t)=>a+(b-a)*t;
  const clamp=t=>min(1,max(0,t));
  const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
  const bell=(x,c,w)=>exp(-(((x-c)/w)**2));
  const rad=pi/180;
  // y, anterior, posterior, half-width, offset to the lateral side
  const long=[
    [115,10.3,-11.3,10.1,0],[105,10.45,-11.5,10.15,0],[97,10.35,-11.2,9.97,.02],
    [91,10.05,-10.75,9.55,.12],[84,9.66,-9.95,8.99,.26],[78,9.2,-9.16,8.42,.4],
    [72,8.5,-8.2,7.62,.5],[65,7.53,-7.14,6.71,.36],[60,6.56,-6.4,6.12,.02],
    [56,6.05,-5.9,5.68,-.19],[53.5,6.2,-5.45,5.35,-.11],[51,6.1,-5.06,5.17,.01],
    [49,5.46,-5.0,5.12,.08],[46.5,4.97,-5.81,4.97,.1],[43,4.7,-7.0,5.47,.12],
    [39,4.32,-8.33,6.06,.23],[35.5,4,-8.84,6.22,.33],[32,3.67,-8.69,5.94,.42],
    [28,3.34,-7.75,5.3,.52],[23,3.01,-6.18,4.36,.55],[18,2.81,-4.95,3.54,.43],
    [14,2.79,-4.25,3.01,.22],[11,2.96,-3.84,2.74,.05],
    [9.5,3.1,-3.74,2.75,0]
  ].map(([y,f,b,w,x])=>[y,f,y,b,w,x]);
  // Dorsal and plantar landmarks. Progress along the sole is deliberately
  // faster around the calcaneus than across the crown of the ankle.
  const foot=[
    [8.38,3.46,7.42,-3.99,2.98,0],[7.65,4.18,5.45,-4.41,3.04,0],
    [6.99,5.46,3.32,-4.53,3.01,0],[6.27,6.92,1.52,-3.99,3.08,.01],
    [5.69,8.33,.46,-2.81,3.12,.04],[5.22,9.6,.06,-1.03,3.17,.08],
    [4.8,10.76,.08,.99,3.33,.1],[4.48,11.71,.26,3.22,3.57,.11],
    [4.18,12.61,.44,5.45,3.88,.09],[3.97,13.44,.45,7.63,4.2,.05],
    [3.68,14.19,.25,9.61,4.53,.02],[3.32,14.87,.04,11.42,4.75,0],
    [2.97,15.48,.01,13.09,4.84,0],[2.68,15.97,.11,14.62,4.82,0],
    [2.44,16.31,.29,15.82,4.75,0]
  ];
  const widthMarks=[-4.75,-2.07,-.05,1.73,3.33,4.75];
  // Distal centre, half-width, radius of pulp, length to tip, nail width/length, twist.
  const toes=[
    [-3.21,1.245,1.142,20.47,.746,1.47,-.063],
    [-.986,.946,.952,20.06,.69,1.02,.016],
    [.836,.84,.866,19.34,.683,.917,.058],
    [2.449,.733,.778,18.46,.654,.78,.092],
    [3.865,.641,.71,17.29,.61,.645,.143]
  ];
  const slope=x=>.046*(x+2.55)**2;
  const web=x=>16.16-slope(x);
  const signedPow=(v,k)=>Math.sign(v)*abs(v)**k;
  // Subdivide once per template, not once per slider movement. Non-position
  // channels travel with the surface (nail coordinates, folds, pad warmth).
  function refine(P,F){
    const sum=(a,b,k=1)=>{for(let i=0;i<a.length;i++)a[i]+=k*b[i];return a};
    const zero=()=>Array(P[0].length).fill(0),scale=(a,k)=>a.map(x=>x*k);
    const centers=F.map(f=>scale(f.reduce((s,i)=>sum(s,P[i]),zero()),1/f.length));
    const around=P.map(()=>[]),adj=P.map(()=>[]),edges=new Map();
    const fe=F.map((f,j)=>f.map((a,i)=>{
      const b=f[(i+1)%f.length],key=min(a,b)*P.length+max(a,b);
      around[a].push(j);
      let e=edges.get(key);
      if(!e){e={a,b,f:[],id:P.length+centers.length+edges.size};edges.set(key,e);adj[a].push(b);adj[b].push(a)}
      e.f.push(j);return e.id;
    }));
    const Q=P.map((p,i)=>{
      const n=adj[i].length,acc=scale(p,n-2);
      for(const j of around[i])sum(acc,centers[j],1/n);
      for(const j of adj[i])sum(acc,P[j],1/n);
      return scale(acc,1/n);
    });
    for(const c of centers)Q.push(c);
    for(const {a,b,f} of edges.values()){
      if(f.length!==2)throw Error('Open skin edge');
      Q.push(scale(sum(sum(sum(P[a].slice(),P[b]),centers[f[0]]),centers[f[1]]),.25));
    }
    const faces=[];
    F.forEach((f,j)=>f.forEach((a,i)=>faces.push([a,fe[j][i],P.length+j,fe[j][(i+f.length-1)%f.length]])));
    return {P:Q,F:faces};
  }
  // Cross sections continue over the metatarsal heads and split only at
  // the webs. A single vertex at each fork is shared by the adjacent toes.
  function sculpt(hose){
    let P=[],F=[],last;
    function add(x,y,z,v,tx=0,tz=-5,up=0,blush=0,shade=0){
      return P.push([x,y,z,v,tx,tz,up,blush,shade,0,0])-1;
    }
    function join(a,b){
      if(!a)return;
      for(let i=0;i<a.length;i++){const j=(i+1)%a.length;F.push([a[i],b[i],b[j],a[j]])}
    }
    const ring=(n,cb)=>Array.from({length:n},(_,i)=>{
      const id=cb(i),a=(i-6)*pi/12;
      P[id][9]=sin(a);P[id][10]=cos(a);return id;
    });
    const leg=[];
    for(let i=0;i<long.length-1;i++){
      let count=max(1,Math.ceil((long[i][0]-long[i+1][0])/1.52));
      for(let j=0;j<count;j++)leg.push(spline(long,i,j/count));
    }
    leg.push(long.at(-1));
    let rows=leg.concat(foot);
    rows.forEach(([fy,fz,by,bz,w,o],row)=>{
      const v=row<leg.length?fy:9.5-(row-leg.length+1)*1.42;
      const ringIds=ring(24,i=>{
        const a=(i-6)*pi/12,c=cos(a),q=sin(a),top=(1+c)/2;
        let x=w*q*1.011+o,y=mix(by,fy,top),z=mix(bz,fz,top);
        if(v>8){
          z+=.41*bell(y,51.5,2.1)*bell(x,0,2.1)*max(0,c)+.21*bell(x,-.38,1.1)*bell(y,36,10)*max(0,c);
          z-=.27*bell(y,48.9,.96)*max(0,c)+.18*bell(y,50.8,1.15)*max(0,-c);
          x+=.22*bell(y,54,2.25)*q-.21*bell(y,57,3.6)*max(0,-q);
          x-=.32*bell(y,37.5,5.6)*max(-q,0)*max(-c,0)*2.7;
          z+=.16*bell(y,35,6.8)*max(-c,0)*bell(q,.05,.24);
          x-=.2*bell(y,13.2,4)*q*max(-c,0);
        }
        x+=q*.09*bell(y,51.1,1.2);
        if(row>=leg.length){
          const k=row-leg.length, blend=smooth(5,14,k), j=i<=12?i:24-i;
          // Progressively distribute the circumference across the five rays.
          // One unbroken family of sections, including both lateral walls.
          const ray=j===0?-4.75:j===12?4.75:j===1?-4.43:j===11?4.56:
            j%2?widthMarks[(j-1)/2]:(widthMarks[j/2-1]+widthMarks[j/2])*.5;
          const linear=mix(q,ray/4.75,blend);
          x=w*linear+o;
          const side=smooth(3,10,k), round=signedPow(c,1-.47*side);
          const height=mix(round,Math.sign(c)*(j===0||j===12?0:j===1||j===11?.69:1),blend);
          const ridge=i%2?-.12:.065;
          const instep=-.114*x*side;
          const fascia=bell(x,-1.2,2.35)*bell(k,7,2.88)*.245;
          const high=fy+instep+fascia+ridge*blend*blend*(hose?.12:1);
          const low=by+.022*x*blend-ridge*blend*(hose?.08:.53);
          y=mix(low,high,(height+1)*.5);
          z=mix(bz,fz,top)-slope(x)*smooth(6,14,k);
          // Maintain a rounded heel and a low outer column opposite the arch.
          y-=.25*bell(k,6.7,2.9)*q*(1-c*c);
          y+=1.32*bell(z,6.1,3.45)*bell(x,-2.34,2.23)*(1-smooth(.3,3.45,y));
          x+=.57*bell(z,6.85,3.8)*max(0,-q)**2;
          x+=.16*bell(z,11.7,1.49)*max(0,q)**3;
          x-=.17*bell(z,13.84,1.85)*max(0,-q)**3;
        }
        // The lateral malleolus sits lower and farther back. Hollow out
        // the narrow channels on each side of the Achilles tendon.
        const lateral=q>0;
        x+=q*.49*bell(y,lateral?7.48:8.69,1.37)*bell(z,lateral?-1.14:-.12,1.43);
        x-=.21*q*bell(y,9.24,2.93)*bell(z,-2.47,.97);
        z-=.126*bell(x,0,.88)*bell(y,10.34,4.42)*max(-c,0);
        return add(x,y,z,v);
      });
      if(!last)F.push(ringIds.slice());join(last,ringIds);last=ringIds;
    });
    const toeV=9.5-foot.length*1.42;
    if(hose){
      // Knit enclosure, not a scaled copy of the toes. The end rolls over a
      // transverse seam; a single polygon fan here would pinch all highlights.
      const rows=[ // axial coordinate, chord width, top, sole, lateral shift
        [16.72,4.77,2.48,.135,0],[17.25,4.76,2.48,.012,.005],
        [17.86,4.75,2.44,-.036,.011],[18.52,4.73,2.42,-.048,.012],
        [19.08,4.68,2.39,-.042,-.012],[19.52,4.61,2.31,-.01,-.051],
        [19.94,4.50,2.18,.064,-.13],[20.29,4.32,1.92,.247,-.207],
        [20.515,4.075,1.591,.49,-.315],[20.656,3.82,1.29,.77,-.42],
        [20.699,3.655,1.125,.942,-.51]
      ];
      for(const [front,w,ht,lo,dx] of rows){
        const next=ring(24,i=>{
          const a=(i-6)*pi/12,c=cos(a),q=sin(a),j=i>12?24-i:i;
          const v=smooth(16.1,19.24,front);
          const x=dx+w*mix(signedPow(q,1.12),(j-6)/6,.28)+.232*v*smooth(.45,1,q);
          const f=signedPow(c,.39), h=ht-(.113+.008*v)*x;
          const roll=smooth(19.32,20.7,front);
          const y=mix(lo-v*(.084+.061*bell(x,-3.42,1.71))+.019*x*roll,h+.004*v,(1+f)*.5)+roll*.034*x*f;
          const z=front-slope(x)-v*(.025*(x+2.55)**2+.019*x+.037)
            -.239*roll*smooth(3.31,4.6,abs(x))+.11*c*(1-v)+v*(.146+.36*smooth(1.75,4.6,x));
          return add(x,y,z,toeV-(front-16.1));
        });
        join(last,next);last=next;
      }
      for(let i=0;i<12;i++){
        const ids=[last[i],last[(24-i)%24],last[23-i],last[i+1]];
        F.push([...new Set(ids)]);
      }
    }else{
      // The shared rails form a U-shaped interdigital fold. All five roots
      // start downstream of their web (no backwards or overlapping rows).
      const rails=[last[0]];
      for(let i=1;i<5;i++){
        const x=widthMarks[i];rails.push(add(x,1.26-.054*x,web(x)+.166,toeV,0,-5,0,.23,.445));
      }
      rails.push(last[12]);
      toes.forEach(([mid,w,h,end,nw,nl,tilt],k)=>{
        const j=1+2*k,big=k===0,root=(widthMarks[k]+widthMarks[k+1])*.5;
        let prev=[rails[k],last[j],last[j+1],last[j+2],rails[k+1],last[22-j],last[23-j],last[24-j]];
        // Root, flexor crease, proximal joint, pad, then rounded distal tip.
        // Height and width profiles vary independently so the smaller toes
        // curve down sooner and the hallux retains its broad nail bed.
        const profile=[
          [.091,1.025,.94,.298],[.148,.993,.901,.343],[.217,.964,.877,.37],
          [.285,.946,.893,.316],[.347,.956,.925,.237],[.412,.957,.923,.16],
          [.495,.941,.896,.114],[.575,.967,.934,.052],[.688,1,1,.014],
          [.776,.994,.994,.009],[.849,.943,.943,.055],[.916,.806,.819,.151],
          [.964,.596,.624,.352],[.995,.322,.361,.607],[1.004,.134,.152,.829]
        ];
        for(const [t,wide,thick,rise] of profile){
          const drift=smooth(0,.87,t),fold=1-smooth(.12,.72,t);
          const center=mix(root,mid,drift)+[.036,-.025,.015,.085,.112][k]*sin(t*pi);
          const here=ring(8,i=>{
            const a=(i-2)*pi/4,c=cos(a),q=sin(a),side=i===0||i===4;
            const dx=w*(wide+(big?.024:0)*bell(t,.43,.14))*q*(side?1.086:1.152);
            // A shared web must open monotonically even for the longest
            // toe setting. Do not let either first ring cross its neighbour.
            const slot=.5*(widthMarks[k+1]-widthMarks[k]);
            const open=root+q*(slot-.027)*(side?1:.99);
            const x=mix(open,center+dx,smooth(.06,.325,t));
            const start=web(root);
            const z=mix(start,end,t)-fold*(slope(x)-slope(root))*.76+fold*c*.152-tilt*q*t*wide;
            const joint=(big?.073:.138)*bell(t,big?.414:.342,.09)-.031*bell(t,big?.472:.413,.04);
            const ry=h*thick,base=mix(rise,h*rise,smooth(.84,1,t));
            let y=base+ry*(1+c*(i===2||i===6?1.063:1.142));
            y+=joint*max(0,c)+.059-.066*q*h*(1-.53*t)+.033*bell(t,.98,.09);
            y+=.068*bell(t,.22,.14)*max(0,-c)+.09*fold*(big?1:0)*max(0,c);
            const shade=.26*fold*(1-abs(c))+.19*bell(t,.21,.085)*max(0,-c)+.16*abs(q)*(1-.68*t);
            const nx=(dx+.06*w*q*(1-t))/(nw*w), nz=(mix(start,end,t)-(end-.245-nl*.5))/(nl*.5);
            return add(x,y,z,toeV-4*t,nx,nz,c,.24+.56*bell(t,.736,.216),shade);
          });
          join(prev,here);prev=here;
        }
        F.push(prev.slice().reverse());
      });
    }
    for(let i=0;i<2;i++)({P,F}=refine(P,F));
    // Small reliefs on the subdivided surface (centimetres). Both layers
    // share plantar landmarks; taut knit bridges the narrowest creases.
    for(const p of P){
      const [x,y,z,v,tx,tz,up]=p;
      if(v>6)continue;
      const sole=1-smooth(.32,1.68,y), dorsal=smooth(1.44,2.8,y);
      const line=z+.044*(x+2.52)**2;
      if(hose){
        const outer=smooth(2.82,4.61,x)*smooth(11.8,14.1,z);
        p[0]+=.109*outer;
        p[1]+=(.112*(1-2*sole)-.059)*outer;
      }
      const heads=.15*bell(x,-2.87,1.36)+.11*bell(x,.26,1.68)+.094*bell(x,3.1,1.05);
      p[1]+=sole*(.091-.126*bell(z,-1.2,1.76)*bell(x,0,2.02)
        -heads*bell(line,13.45,1.82)+.052*bell(x,-1.62,1.36)*bell(z,10,1.12)
        +(hose?.012:.078)*bell(line,15.75,.32)*bell(x,0,4.2));
      const tendon=bell(x,-2.92+.18*(14-z),.34)+.75*bell(x,-.99+.09*(14-z),.31)
        +.55*bell(x,.91-.055*(14-z),.26)+.41*bell(x,2.51-.12*(14-z),.283);
      p[1]+=dorsal*bell(z,12.05,3.02)*tendon*(hose?.021:.045);
      if(!hose&&up>.2){
        const bed=(abs(tx)**3.6+abs(tz+.1*tx*tx)**3.6)**(1/3.6);
        p[1]+=(.044*(1-smooth(.71,1.12,bed))-.012*bell(bed,1.14,.143))*smooth(.2,.6,up);
      }
    }
    return {P,F};
  }
  function template(hose){
    const {P,F}=sculpt(hose),index=[],seam=[],remap=new Map();
    const uv=P.map(p=>.5+Math.atan2(p[9],p[10])/(2*pi));
    function duplicate(i){
      if(!remap.has(i)){
        const j=P.length;remap.set(i,j);P.push(P[i]);uv.push(uv[i]+1);seam.push([i,j]);
      }
      return remap.get(i);
    }
    for(const f of F){
      const us=f.map(i=>uv[i]);
      let [a,b,c,d]=max(...us)-min(...us)>.5&&hose?f.map(i=>uv[i]<.5?duplicate(i):i):f;
      index.push(a,b,c,c,d,a);
    }
    const mirrored=index.slice();
    for(let i=0;i<index.length;i+=3){mirrored[i]=index[i+2];mirrored[i+2]=index[i]}
    const rest=new Float32Array(P.length*3),tex=new Float32Array(P.length*2),detail=new Float32Array(P.length*4);
    P.forEach(([x,y,z,v,tx,tz,up,blush,shade],i)=>{
      rest.set([x,y,z],i*3);tex.set([uv[i],v],i*2);detail.set([tx,tz,up,blush-shade*2],i*4);
    });
    return {rest,tex,detail,index,mirrored,seam};
  }
  const skinBase=template(false),silkBase=template(true);
  // One normal per subdivision quad, shared with equal weight at all four
  // corners. Merge UV duplicates before normalisation. This removes the
  // alternating triangle diagonal from specular highlights.
  function smoothNormals(geo,patch){
    const {position,uv}=geo.attributes,idx=patch?.index??geo.index.array,p=position.array;
    const {seam}=geo.userData;
    if(!geo.attributes.normal)geo.setAttribute('normal',new T.BufferAttribute(new Float32Array(p.length),3));
    const normal=geo.attributes.normal,n=normal.array;
    if(patch){for(const j of patch.offsets)n[j]=n[j+1]=n[j+2]=0}
    else n.fill(0);
    const tangent=geo.attributes.weft,warp=tangent?.array,tex=uv.array;
    if(warp)warp.fill(0);
    for(let k=0;k<idx.length;k+=6){
      const a=3*idx[k],b=3*idx[k+1],c=3*idx[k+2],d=3*idx[k+4];
      const x=p[c]-p[a],y=p[c+1]-p[a+1],z=p[c+2]-p[a+2];
      const X=p[d]-p[b],Y=p[d+1]-p[b+1],Z=p[d+2]-p[b+2];
      const nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X;
      const dv=tex[idx[k+2]*2+1]-tex[idx[k]*2+1],dw=tex[idx[k+4]*2+1]-tex[idx[k+1]*2+1];
      for(let m=0;m<4;m++){
        const j=m===0?a:m===1?b:m===2?c:d;
        if(patch&&!patch.mask[j/3])continue;
        n[j]+=nx;n[j+1]+=ny;n[j+2]+=nz;
        if(warp){warp[j]+=x*dw-X*dv;warp[j+1]+=y*dw-Y*dv;warp[j+2]+=z*dw-Z*dv}
      }
    }
    for(const attr of tangent?[normal,tangent]:[normal]){
      const data=attr.array;
      for(const [i,j] of seam)for(let k=0;k<3;k++)data[3*j+k]=data[3*i+k]+=data[3*j+k];
      const count=patch?patch.offsets.length:attr.count;
      for(let i=0;i<count;i++){
        const j=patch?patch.offsets[i]:3*i;
        const l=1/sqrt(max(1e-16,data[j]**2+data[j+1]**2+data[j+2]**2));
        data[j]*=l;data[j+1]*=l;data[j+2]*=l;
      }
      attr.needsUpdate=true;
    }
  }
  function surface(base,side,map){
    const {rest,tex,detail,index,mirrored,seam}=base;
    const pos=new Float32Array(rest.length),geo=new T.BufferGeometry();
    for(let i=0,j=0;i<pos.length;i+=3,j+=2){
      const p=map(rest[i],rest[i+1],rest[i+2],tex[j+1]);
      pos[i]=p[0];pos[i+1]=p[1];pos[i+2]=p[2];
    }
    geo.userData.seam=seam;
    geo.setAttribute('position',new T.BufferAttribute(pos,3));
    geo.setAttribute('rest',new T.BufferAttribute(rest,3));
    geo.setAttribute('uv',new T.BufferAttribute(tex,2));
    geo.setAttribute('features',new T.BufferAttribute(detail,4));
    geo.setIndex(side>0?index:mirrored);smoothNormals(geo);
    return geo;
  }
  function spline(rows,i,t){
    const a=rows[max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[min(i+2,rows.length-1)];
    return b.map((x,k)=>x+.5*t*(c[k]-a[k]+t*(2*a[k]-5*x+4*c[k]-d[k]+t*(3*(x-c[k])+d[k]-a[k]))));
  }
  function build(side,s){
    const d=side, right=d>0, fat=(s.full-50)/50, upper=(s.thigh-50)/50, lower=(s.calf-50)/50, ankle=(s.ankle-50)/50;
    const longLeg=1+(s.length-50)*.00195, wide=1+(s.width-50)*.0042, depth=1+(s.depth-50)*.0052;
    const fl=1+(s.size-50)*.0035, toeLen=(s.toes-50)*.028,spread=(s.spread-50)*.003;
    // hip XZ, knee XZ, ankle XZ, toe turnout and plantar flexion
    const poses=[
      [[-9.8,0,-7.8,3,-8,0,-16,0],[9.8,-1,6.9,12,4.5,-11,1,36]],
      [[-10,0,-8,2,-8,0,-10,0],[10,0,8,2,8,0,10,0]],
      [[-10,1,-3,12,7,11,-18,19],[10,-1,6,-1,-3,-7,7,0]],
      [[-9.8,0,-9,9,-11,-11,-24,29],[9.8,-1,7.5,4,8,0,12,0]]
    ];
    let [hx,hz,kx,kz,ax,az,yaw,point]=poses[s.pose][+right];
    const hipAdjust=(fat*.23+upper*.22)*9;
    hx+=side*hipAdjust; kx+=side*(s.stance-50)*.056; ax+=side*(s.stance-50)*.138;
    point=clamp((point+s.tip*.53)/65)*65;
    const turn=yaw*rad, ang=point*rad;
    let bottom=100, contact=[];
    const crown=s.hem;
    const shinZ=(kz-az)/(43*longLeg), shinX=(kx-ax)/(43*longLeg);
    const shank=44*longLeg*sqrt(max(.5,1-shinZ*shinZ-shinX*shinX));
    function map(x,y,z,v){
      const footZone=1-smooth(5,16,v), thigh=smooth(51,82,v),calf=bell(v,35.5,10.9),heel=bell(v,10,6);
      const scale=1+fat*(.135+.096*thigh)+.217*upper*thigh+.223*lower*calf+.171*ankle*heel;
      let pinch=(s.style!==5)?1-.015*bell(v,crown-1.8,2.6)+.011*bell(v,crown+1.1,1.2):1;
      let X=x*d*mix(scale*pinch,wide,footZone),Z=z*mix(scale*pinch,fl,footZone),Y=y*(1+(depth-1)*(1-smooth(3.8,12,y)));
      if(v<7){
        Z+=smooth(14,19,z)*toeLen;
        X*=1+spread*smooth(12,19,z);
        const arch=(s.arch-50)*(1-smooth(2,7,v));
        Y+=smooth(2,6,y)*bell(z,8,4)*arch*.014;
        Y+= (1-smooth(.4,3.2,y))*bell(z,6,3.5)*bell(x,-1.65,2.53)*arch*.015;
      }
      // Dorsiflex the toes around a finite-radius metatarsal bend as the
      // heel rises. Preserve arc length rather than hinging a single row.
      if(ang>0&&z>12){
        const start=12.32*fl,span=4.63*fl+.38*toeLen;
        const angle=.83*ang,arc=span/angle;
        const phi=angle*clamp((Z-start)/span),beyond=max(0,Z-start-span);
        const h=Y-1.47*depth;
        if(phi>0){
          Y+= (arc-h)*(1-cos(phi))+beyond*sin(phi);
          Z=start+(arc-h)*sin(phi)+beyond*cos(phi);
        }
      }
      // Reduce rear compression at full plantar flexion. Only the forward
      // column follows the entire rotation up to the ankle crease.
      const bend=ang*(1-smooth(4,18,v))*(1-.38*smooth(-1,-4,z)*smooth(1,7,v));
      let dy=Y-7;
      let by=dy*cos(bend)-Z*sin(bend), bz=Z*cos(bend)+dy*sin(bend);
      const sy=turn*(1-.85*smooth(7,53,v));
      let rx=X*cos(sy)+bz*sin(sy),rz=bz*cos(sy)-X*sin(sy);
      const pass=smooth(44,58,v);
      const cross=smooth(7,25,v);
      let cx=mix(ax+(kx-ax)*(v-7)/44,kx+(hx-kx)*(v-51)/46,pass);
      let cz=mix(az+(kz-az)*(v-7)/44,kz+(hz-kz)*(v-51)/46,pass);
      cx=mix(ax,cx,smooth(1,15,v));cz=mix(az,cz,smooth(1,15,v));
      let dyAxis=mix((v-7)*(shank/44),shank+(v-51)*longLeg,pass);
      let tilt=-(rx*mix(shinX,(hx-kx)/46,pass)+rz*mix(shinZ,(hz-kz)/46,pass))*cross;
      let py=mix(by,dyAxis,smooth(8.3,16.8,v))+tilt;
      let px=cx+rx, pz=cz+rz;
      if(v<5&&py<bottom)bottom=py;
      return [px,py,pz];
    }
    const body=surface(skinBase,d,map),fabric=surface(silkBase,d,map);
    // Clearance belongs to the rest garment, not to the renderer. Recalculate
    // its true normals after offsetting, before creating interaction data.
    const cloth=fabric.attributes,positions=cloth.position.array,normals=cloth.normal.array;
    for(let i=0,j=0;i<positions.length;i+=3,j+=2){
      const angle=(cloth.uv.array[j]-.5)*2*pi;
      const edge=crown-cloth.uv.array[j+1]+.72*cos(angle)+.32*sin(angle);
      const clearance=.078+.046*bell(edge,.32,.43)+.021*bell(edge,3.62,.49);
      positions[i]+=clearance*normals[i];positions[i+1]+=clearance*normals[i+1];positions[i+2]+=clearance*normals[i+2];
    }
    fabric.setAttribute('weft',new T.BufferAttribute(new Float32Array(positions.length),3).setUsage(T.DynamicDrawUsage));
    smoothNormals(fabric);
    const lift=-bottom+.079;
    for(let geo of [body,fabric])geo.translate(0,lift,0);
    fabric.userData.base=positions.slice();fabric.userData.normals=normals.slice();fabric.userData.weft=cloth.weft.array.slice();
    for(const [x,y,z,w,l] of [[0,.3,-.7,3.9,4.3],[0,.17,6,3.6,4.2],[0,.05,12,5.6,4.2],[-1.1,.18,17,5.05,3.5],[-2.7,.55,19.9,3.6,1.5]]){
      let v=map(x,y,z,-10);contact.push([v[0],v[1]+lift,v[2],w*wide,l*fl,turn]);
    }
    return {body,fabric,contact,ankle:[ax,lift,az],knee:[kx,shank+lift,kz],side};
  }
  // Separating planes sampled along world height. Use the convex support of
  // each *posed* envelope instead of fixed leg radii. The separation axis can
  // rotate with height (essential for the crossed pose).
  const bins=160,axes=24;
  const sx=Float64Array.from({length:axes},(_,i)=>cos(2*pi*i/axes));
  const sz=Float64Array.from({length:axes},(_,i)=>sin(2*pi*i/axes));
  function support(leg){
    const p=leg.fabric.attributes.position.array,table=new Float32Array(bins*axes).fill(-1e3);
    for(let i=0;i<p.length;i+=3){
      const b=max(0,min(bins-1,Math.floor(p[i+1])))*axes,x=-leg.side*p[i],z=-leg.side*p[i+2];
      for(let j=0;j<axes;j++)table[b+j]=max(table[b+j],x*sx[j]+z*sz[j]);
    }
    return table;
  }
  function fitPair(legs){
    const [left,right]=legs.map(support),levels=[];
    for(let y=0;y<bins;y++){
      const b=y*axes;
      let best=-Infinity,axis=0,offset=0;
      for(let j=0;j<axes;j++){
        const i=b+j,lo=max(j,i-axes),hi=min((bins-1)*axes+j,i+axes);
        const a=max(left[i],left[lo],left[hi]),c=max(right[i],right[lo],right[hi]);
        if(-a-c>best){best=-a-c;axis=j;offset=(a-c)*.5}
      }
      levels.push({x:sx[axis],z:sz[axis],offset,gap:best,dx:0,dz:0});
    }
    // Spread the minimum necessary correction along the limbs, moving skin,
    // garment and ground contacts together, not just clipping the inner sides.
    for(let y=0;y<bins;y++){
      let peak=0,dx=0,dz=0;
      for(let k=0;k<bins;k++){
        const r=levels[k];if(r.gap>.23)continue;
        const w=(.23-r.gap)*.5*bell(max(15,y),max(15,k),15);
        peak=max(peak,w);dx+=r.x*w*w;dz+=r.z*w*w;
      }
      const f=peak/max(1e-7,Math.hypot(dx,dz));
      levels[y].dx=f*dx;levels[y].dz=f*dz;
    }
    const dx=new Float32Array(bins),dz=new Float32Array(bins);
    for(let y=0;y<bins;y++){
      let sum=0;
      for(let k=max(0,y-6);k<=min(bins-1,y+6);k++){
        const w=bell(y,k,3.3);sum+=w;dx[y]+=w*levels[k].dx;dz[y]+=w*levels[k].dz;
      }
      dx[y]/=sum;dz[y]/=sum;
    }
    // A tip and a heel can meet at right angles. Satisfy both planes
    // after smoothing instead of averaging their clearances away.
    for(let pass=0;pass<2;pass++)for(let y=0;y<bins;y++){
      const r=levels[y],lack=(.18-r.gap)*.5-dx[y]*r.x-dz[y]*r.z;
      if(lack<=0)continue;
      for(let k=0;k<bins;k++){
        const w=lack*bell(max(15,y),max(15,k),15);
        dx[k]+=w*r.x;dz[k]+=w*r.z;
      }
    }
    for(const leg of legs){
      const {side,body,fabric,contact,ankle,knee}=leg;
      function shift(p,j=0){
        const y=max(0,min(bins-1.01,p[j+1]-.5)),a=Math.floor(y);
        p[j]+=side*mix(dx[a],dx[a+1],y-a);p[j+2]+=side*mix(dz[a],dz[a+1],y-a);
      }
      for(const geo of [body,fabric]){
        const p=geo.attributes.position.array;
        for(let j=0;j<p.length;j+=3)shift(p,j);
        smoothNormals(geo);
      }
      for(const c of contact)shift(c);shift(ankle);shift(knee);
      const data=fabric.userData;
      data.base.set(fabric.attributes.position.array);data.normals.set(fabric.attributes.normal.array);
      data.weft.set(fabric.attributes.weft.array);data.planes=levels;data.side=side;
    }
    return levels;
  }
  return {build,fitPair,smoothNormals,refine};
})();


