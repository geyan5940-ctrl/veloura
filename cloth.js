// Local quasi-static position-based cloth. The drag handle supplies one
// direction D. Solve a scalar displacement u on the welded rest mesh, so
// p = rest + u*D. Projection perpendicular to D is invariant: unlike free
// per-vertex pushes the sheet cannot turn inside out along the pull axis.
window.AtelierCloth=(()=>{
  const {sqrt,min,max,abs}=Math;
  const sat=x=>max(0,min(1,x));
  const smooth=t=>(t=sat(t),t*t*(3-2*t));
  const dot=(a,i,d)=>a[i]*d.x+a[i+1]*d.y+a[i+2]*d.z;
  function bind(geo){
    const count=geo.attributes.position.count;
    // The sculpt's original rings bunch up and fan out over the toe joints.
    // Use a continuous textile chart there, shared by ray hits and rendering.
    const {uv,rest}=geo.attributes,knit=uv.clone();
    for(let i=0;i<count;i++){
      const u=uv.getX(i),v=uv.getY(i),x=rest.getX(i),y=rest.getY(i),z=rest.getZ(i);
      if(v>5||z<=6)continue;
      const w=smooth((z-6)/6),angle=.25-abs(u-.5);
      const dorsal=smooth((angle+.11)/.22);
      const across=angle>0?.5+x/23:Math.round(u)-x/23;
      const along=(9.35-z+.58*(y-4))*dorsal+(4.3-z-.36*y)*(1-dorsal);
      knit.setXY(i,u+w*smooth(abs(angle)/.135)*(across-u),v+w*(along-v));
    }
    geo.setAttribute('uv1',knit);
    for(const key of ['stretch','lift'])geo.setAttribute(key,new THREE.BufferAttribute(new Float32Array(count),1).setUsage(THREE.DynamicDrawUsage));
    for(const key of ['normal','position'])geo.attributes[key].setUsage(THREE.DynamicDrawUsage);
  }
  // Invert this triangle's UV Jacobian. Chart coordinates stay attached to
  // the stitches, even as the leg bends or the cloth lifts off the surface.
  function knitFrame(geo,{a,b,c},point){
    const {uv1:uv,position}=geo.attributes;
    const pos=i=>new THREE.Vector3().fromBufferAttribute(position,i);
    const p=pos(a),ab=pos(b).sub(p),ac=pos(c).sub(p);
    const du=uv.getX(b)-uv.getX(a),dv=uv.getY(b)-uv.getY(a);
    const su=uv.getX(c)-uv.getX(a),sv=uv.getY(c)-uv.getY(a);
    const det=du*sv-su*dv;
    // The closing row of the toe box can have zero UV area.
    const inverse=abs(det)>1e-9?1/det:0;
    const course=ab.clone().multiplyScalar(sv).addScaledVector(ac,-dv).multiplyScalar(inverse);
    const wale=ac.clone().multiplyScalar(du).addScaledVector(ab,-su).multiplyScalar(inverse);
    const chart=[point.x-Math.floor(point.x),point.y,
      min(72,max(15,course.length())),min(1.8,max(.48,wale.length()))];
    return {chart,course:course.normalize(),wale:wale.normalize()};
  }
  // Upgrade old rest-space holes on load, without clearing saved looks.
  function restoreCuts(geo,cuts){
    const {rest,uv1:uv}=geo.attributes,indices=geo.index.array;
    cuts.forEach((cut,i)=>{
      if(cut.chart)return;
      const at=new THREE.Vector3(...cut.start),p=new THREE.Vector3();
      let closest=0,best=Infinity;
      for(let k=0;k<rest.count;k++){
        const d=p.fromBufferAttribute(rest,k).distanceToSquared(at);
        if(d<best){best=d;closest=k}
      }
      const j=3*Math.floor(indices.indexOf(closest)/3);
      const face={a:indices[j],b:indices[j+1],c:indices[j+2]};
      const {chart}=knitFrame(geo,face,new THREE.Vector2().fromBufferAttribute(uv,closest));
      const size=min(chart[1]>9?10:4,cut.size*.67);
      cuts[i]={chart,tilt:0,size,width:min(size*cut.ratio*1.1,chart[2]*.16)};
    });
  }
  // Build the material neighbourhood once per grab, including both diagonals
  // of each subdivision quad. Never treat a UV seam as a free boundary.
  function patch(geo,center,axis){
    const {base:q,normals:n,seam}=geo.userData,count=q.length/3;
    const id=new Int32Array(count).fill(-1),vertices=[],dist=[],front=[];
    for(let i=0;i<count-seam.length;i++){
      const j=3*i,x=q[j]-center.x,y=q[j+1]-center.y,z=q[j+2]-center.z;
      const d2=x*x+y*y+z*z;
      if(d2>144)continue;
      const side=dot(n,j,axis);
      if(side<-.66)continue;
      id[i]=vertices.length;vertices.push(i);dist.push(d2);front.push(side);
    }
    for(const [i,j] of seam)id[j]=id[i];
    const tris=[],edges=[],lengths=[],weights=[],idx=geo.index.array;
    const size=vertices.length,denom=new Float32Array(size),area=new Float32Array(size);
    const seen=new Set();
    function edge(i,j){
      const key=min(i,j)*size+max(i,j);if(seen.has(key))return;
      seen.add(key);
      const a=3*vertices[i],b=3*vertices[j];
      const l=Math.hypot(q[a]-q[b],q[a+1]-q[b+1],q[a+2]-q[b+2]);
      const w=1/max(.065,l);denom[i]+=w;denom[j]+=w;
      edges.push(i,j);lengths.push(l);weights.push(w);
    }
    function face(i,j,k){
      if(i<0||j<0||k<0)return;
      const a=3*vertices[i],b=3*vertices[j],c=3*vertices[k];
      const x=q[b]-q[a],y=q[b+1]-q[a+1],z=q[b+2]-q[a+2];
      const X=q[c]-q[a],Y=q[c+1]-q[a+1],Z=q[c+2]-q[a+2];
      const ax=y*Z-z*Y,ay=z*X-x*Z,az=x*Y-y*X;
      const ar=Math.hypot(ax,ay,az);
      area[i]+=ar;area[j]+=ar;area[k]+=ar;
      tris.push(i,j,k,ax,ay,az,ar);
      edge(i,j);edge(j,k);edge(k,i);
    }
    for(let m=0;m<idx.length;m+=6){
      // Second and fifth indices are opposite corners in either winding.
      const a=id[idx[m]],b=id[idx[m+1]],c=id[idx[m+2]],d=id[idx[m+4]];
      if(a<0&&b<0&&c<0&&d<0)continue;
      face(a,b,c);face(c,d,a);if(b>=0&&d>=0)edge(b,d);
    }
    const floats=()=>new Float32Array(size);
    return {vertices,dist,front,area,denom,tris:new Float64Array(tris),
      edges:new Uint32Array(edges),lengths:new Float32Array(lengths),weights:new Float32Array(weights),
      u:floats(),sum:floats(),bound:floats(),free:floats(),gap:floats(),mass:floats(),
      lower:new Float32Array(lengths.length),upper:new Float32Array(lengths.length)};
  }
  function solve(geo,p,d,amount,net){
    const {vertices,dist,front,area,denom,tris,edges,lengths,weights,u,sum,bound,free,gap,mass,upper,lower}=p;
    const {position,stretch,lift}=geo.attributes,{base:q,normals:n,seam}=geo.userData;
    const out=position.array,fl=lift.array,strain=stretch.array,size=u.length;
    const radius=4.15+.99*amount,inv=1/(radius*radius);
    // A unilateral contact barrier at the undeformed envelope pins the back
    // of the stocking. Lift is only allowed along outward-facing rays.
    for(let i=0;i<size;i++){
      const j=3*vertices[i],r=dist[i]*inv;
      const cosine=dot(n,j,d);
      const visible=smooth((front[i]+.32)/.95)*smooth((cosine-.012)/.59);
      const movable=visible*smooth((1.18-r)*3.8);
      gap[i]=max(0,cosine);free[i]=movable;
      let cap=amount;
      const {planes,side}=geo.userData;
      if(planes&&movable){
        // Swept test against the other leg's half-space. A pull through
        // a closed gap stops at contact rather than emerging on the far side.
        for(let t=.33;t<amount+.33;t+=.33){
          const step=min(amount,t),y=q[j+1]+d.y*step;
          const plane=planes[max(0,min(planes.length-1,Math.floor(y)))];
          const dist=side*((q[j]+d.x*step)*plane.x+(q[j+2]+d.z*step)*plane.z-plane.offset);
          if(dist<.032){cap=max(0,t-.33);break}
        }
      }
      bound[i]=movable?cap:0;
      u[i]=min(cap,amount*visible*max(0,1-r)**3/(1+1.4*r));
      mass[i]=movable*(.06+.94*smooth(dist[i]/1.9));
    }
    // For an edge e, constrain |e + D*(u_i-u_j)|. With unit D this
    // reduces to a quadratic interval, computed just once per mouse move.
    const stretchLimit=net?1.84:1.64;
    for(let k=0;k<lengths.length;k++){
      const i=3*vertices[edges[2*k]],j=3*vertices[edges[2*k+1]];
      const a=dot(q,i,d)-dot(q,j,d),l=lengths[k];
      const hi=sqrt(a*a+(stretchLimit*stretchLimit-1)*l*l);
      lower[k]=max(-1.43*l,-a-hi);upper[k]=min(1.43*l,-a+hi);
      // Limit compression on edges parallel to the drag.
      if(a>.45*l)lower[k]=max(lower[k],-.76*l*l/a);
      if(a<-.45*l)upper[k]=min(upper[k],-.76*l*l/a);
    }
    // Propagate the pinned boundary inward first. A soft spring alone can
    // leave very short edges at the toe seam several times too long.
    function envelope(){
      for(let pass=0;pass<48;pass++){
        let changed=false;
        for(let z=0;z<lengths.length;z++){
          const k=pass%2?lengths.length-1-z:z,i=edges[k*2],j=edges[k*2+1];
          if(u[i]>u[j]+upper[k]+1e-6){u[i]=u[j]+upper[k];changed=true}
          if(u[j]>u[i]-lower[k]+1e-6){u[j]=u[i]-lower[k];changed=true}
        }
        if(!changed)break;
      }
    }
    envelope();
    for(let pass=0;pass<8;pass++){
      sum.fill(0);
      for(let e=0;e<edges.length;e+=2){
        const i=edges[e],j=edges[e+1],w=weights[e>>1];
        sum[i]+=u[j]*w;sum[j]+=u[i]*w;
      }
      // Neighbour fairing of the displacement (not the rest shape).
      for(let i=0;i<size;i++){
        if(!free[i]||!denom[i])continue;
        const relax=.69;
        u[i]=min(bound[i],u[i]+relax*(sum[i]/denom[i]-u[i]));
      }
      // Alternate sweeps to avoid a preferred direction on the bias.
      for(let z=0;z<lengths.length;z++){
        const k=pass%2?lengths.length-1-z:z,i=edges[k*2],j=edges[k*2+1];
        const diff=u[i]-u[j],violation=diff-max(lower[k],min(upper[k],diff));
        if(!violation)continue;
        const corr=violation*.86/(mass[i]+mass[j]+1e-6);
        u[i]=min(bound[i],max(0,u[i]-mass[i]*corr));u[j]=min(bound[j],max(0,u[j]+mass[j]*corr));
      }
    }
    envelope();
    // Preserve positive oriented area in the rest tangent plane. For this
    // rank-one displacement the signed area varies linearly with amplitude.
    let scale=1;
    for(let t=0;t<tris.length;t+=7){
      const i=tris[t],j=tris[t+1],k=tris[t+2],a=3*vertices[i],b=3*vertices[j],c=3*vertices[k];
      const du=u[j]-u[i],dv=u[k]-u[i];
      const x=(q[c]-q[a])*du-(q[b]-q[a])*dv,y=(q[c+1]-q[a+1])*du-(q[b+1]-q[a+1])*dv,z=(q[c+2]-q[a+2])*du-(q[b+2]-q[a+2])*dv;
      const delta=(tris[t+3]*(d.y*z-d.z*y)+tris[t+4]*(d.z*x-d.x*z)+tris[t+5]*(d.x*y-d.y*x));
      if(delta<0)scale=min(scale,-.89*tris[t+6]**2/delta);
    }
    for(let i=0;i<size;i++){
      const v=vertices[i],j=v*3,l=u[i]*scale;
      out[j]=q[j]+l*d.x;out[j+1]=q[j+1]+l*d.y;out[j+2]=q[j+2]+l*d.z;
      fl[v]=l*gap[i];
    }
    // Area change, not distance to the cursor, controls the optical density.
    sum.fill(0);
    for(let t=0;t<tris.length;t+=7){
      const i=tris[t],j=tris[t+1],k=tris[t+2],a=3*vertices[i],b=3*vertices[j],c=3*vertices[k];
      const x=out[b]-out[a],y=out[b+1]-out[a+1],z=out[b+2]-out[a+2];
      const X=out[c]-out[a],Y=out[c+1]-out[a+1],Z=out[c+2]-out[a+2];
      const ar=sqrt((y*Z-z*Y)**2+(z*X-x*Z)**2+(x*Y-y*X)**2);
      sum[i]+=ar;sum[j]+=ar;sum[k]+=ar;
    }
    for(let i=0;i<size;i++)if(area[i])strain[vertices[i]]=min(1.9,max(-.54,sum[i]/area[i]-1));
    for(const [i,j] of seam){
      out[3*j]=out[3*i];out[3*j+1]=out[3*i+1];out[3*j+2]=out[3*i+2];
      fl[j]=fl[i];strain[j]=strain[i];
    }
    AtelierShape.smoothNormals(geo);
  }
  function update(geo,uniforms){
    const data=geo.userData,amount=uniforms.extent.value;
    if(!amount&&!data.patch)return;
    const {position,normal,stretch,lift}=geo.attributes;
    if(amount){
      if(!data.patch)data.patch=patch(geo,uniforms.grip.value,uniforms.gripNormal.value);
      solve(geo,data.patch,uniforms.pull.value,amount,uniforms.style.value===3);
    }else{
      data.patch=null;position.array.set(data.base);normal.array.set(data.normals);
      geo.attributes.weft.array.set(data.weft);geo.attributes.weft.needsUpdate=true;
      stretch.array.fill(0);lift.array.fill(0);normal.needsUpdate=true;
    }
    position.needsUpdate=lift.needsUpdate=stretch.needsUpdate=true;
  }
  return {bind,update,knitFrame,restoreCuts};
})();
