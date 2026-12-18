// Inertial deformation of the posed surface. Only a drag supplies angular
// displacement: camera presets, zooming and panning do not impart momentum.
window.AtelierMotion=(()=>{
  const {abs,max,min,ceil,tanh,cos,sin,sqrt}=Math;

  // Only the moving vertices and their one-ring neighbours need new normals.
  // Keep every incident quad (including stationary ones) in original order so
  // the normals match a full rebuild, even at the edge of a soft region.
  function patchFor(geo,weights){
    const mask=new Uint8Array(geo.attributes.position.count),idx=geo.index.array;
    const faces=[],offsets=[],ranges=[],start=geo.groups[2].start;
    for(let k=0;k<weights.length;k+=4)mask[weights[k]]=1;
    for(let k=start;k<idx.length;k+=6){
      const a=idx[k],b=idx[k+1],c=idx[k+2],d=idx[k+4];
      if(mask[a]===1||mask[b]===1||mask[c]===1||mask[d]===1){
        mask[a]||=2;mask[b]||=2;mask[c]||=2;mask[d]||=2;
      }
    }
    for(let k=start;k<idx.length;k+=6){
      if(mask[idx[k]]||mask[idx[k+1]]||mask[idx[k+2]]||mask[idx[k+4]]){
        for(let j=k;j<k+6;j++)faces.push(idx[j]);
      }
    }
    // Group nearby writes to avoid one WebGL transfer per vertex.
    let range;
    for(let i=0;i<mask.length;i++)if(mask[i]){
      offsets.push(3*i);
      if(!range||3*i-range.end>768){range={start:3*i};ranges.push(range)}
      range.end=3*i+3;
    }
    return {mask,index:new Uint32Array(faces),offsets:new Uint32Array(offsets),ranges};
  }

  function spring(frequency,damping,limit,gain){
    const lag=[0,0,0],speed=[0,0,0],angle=[0,0,0];
    function advance(input,dt){
      // Substeps keep the damped spring stable on slow frames. Spread the
      // measured angle over the frame, independently of pointer sample rate.
      const steps=ceil(dt*180),h=dt/steps;
      let moving=false;
      for(let axis=0;axis<3;axis++){
        const delta=max(-.54,min(.54,input[axis]))/steps;
        let x=lag[axis],v=speed[axis];
        for(let j=0;j<steps;j++){
          x+=delta;
          v-=frequency*(frequency*x+2*damping*v)*h;
          x+=h*v;
        }
        if(!gain||abs(x)+abs(v)/frequency<.00012)x=v=0;
        lag[axis]=x;speed[axis]=v;
        angle[axis]=gain*limit*tanh(x/limit);
        if(x||v)moving=true;
      }
      return moving;
    }
    function clear(){lag.fill(0);speed.fill(0);angle.fill(0)}
    return {advance,clear,angle};
  }

  function bind(geo,s){
    const {position,normal}=geo.attributes,p=position.array,weights=geo.userData.soft;
    const base=new Float32Array(weights.length/4*3);
    for(let k=0,j=0;k<weights.length;k+=4,j+=3){
      const i=3*weights[k];base[j]=p[i];base[j+1]=p[i+1];base[j+2]=p[i+2];
    }
    position.setUsage(THREE.DynamicDrawUsage);normal.setUsage(THREE.DynamicDrawUsage);
    const b=(s.bust??50)*.01;
    const mass=(max(0,b-.08)/.92)**1.19;
    const chest=spring(24-10*b,.46-.17*b,.141,mass);
    const hips=spring(19,.39,.089,.91);
    const abdomen=spring(23,.56,.045,.65);
    const input=[0,0,0];
    let active=false,last=0,patch;
    function turn(yaw,pitch,heading){
      if(s.softness===0||(!yaw&&!pitch))return;
      input[0]+=yaw;
      // Project the screen's horizontal pitch axis into model coordinates.
      input[1]+=pitch*cos(heading);input[2]+=pitch*sin(heading);
      active=true;
    }
    function deform(){
      const a=chest.angle,h=hips.angle,m=abdomen.angle;
      const strength=sqrt((s.softness??50)*.02);
      for(let k=0,j=0;k<weights.length;k+=4,j+=3){
        const i=3*weights[k],b=weights[k+1],g=weights[k+2],w=weights[k+3];
        const x=base[j],y=base[j+1],z=base[j+2];
        const yaw=strength*(b*a[0]+g*h[0]+w*m[0]);
        const pitch=strength*(b*a[1]+g*h[1]+w*m[1]),roll=strength*(b*a[2]+g*h[2]+w*m[2]);
        // Rotate around the vertical axis instead of translating a clump of
        // vertices. Opposite sides of the torso then lag in opposite directions.
        const dx=z*yaw,dy=.71*(z*pitch+x*roll);
        p[i]=x+dx-.5*x*yaw*yaw;
        p[i+1]=y+dy+.038*dx*dx;
        p[i+2]=z-x*yaw-.5*z*yaw*yaw-.32*dy*pitch;
      }
      patch??=patchFor(geo,weights);
      position.needsUpdate=true;
      AtelierShape.smoothNormals(geo,patch);
      for(const attr of [position,normal]){
        // A facial pose may also upload ranges in this frame.
        for(const {start,end} of patch.ranges)attr.addUpdateRange(start,end-start);
      }
    }
    function reset(){
      if(!active)return;
      chest.clear();hips.clear();abdomen.clear();input.fill(0);
      active=false;last=0;deform();
    }
    function step(now){
      if(!active)return;
      if(s.softness===0||(last&&now-last>250&&!input.some(Boolean))){reset();return}
      const dt=last?max(.001,min(.08,(now-last)*.001)):1/60;
      const c=chest.advance(input,dt),h=hips.advance(input,dt),m=abdomen.advance(input,dt);
      active=c||h||m;last=active?now:0;
      input.fill(0);deform();
    }
    return {turn,step,reset,get active(){return active}};
  }
  return {bind,patchFor,spring};
})();
