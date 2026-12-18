// Animation channels are evaluated in head-local centimetres. The rest atlas,
// eyelid keys and lip weights are immutable, including after a body resize.
window.AtelierRig=(()=>{
  const T=THREE,{max,min,abs,exp,cos,sin,PI}=Math;
  const clamp=(x,a=0,b=1)=>max(a,min(b,x));
  const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
  const bell=(x,r)=>exp(-((x/r)**2));
  const {eye,lidSlide,socket,mouth}=AtelierFigure;
  const keys=12;
  let template;
  function weights(geo){
    const {rest,features}=geo.attributes;
    const neck=[],lids=[],oral=[];
    for(let i=0;i<rest.count;i++){
      const y=rest.getY(i);if(y<=148)continue;
      const x=rest.getX(i),z=rest.getZ(i),u=abs(x);
      neck.push(i,smooth(148,155,y),0,0);
      const base=features.getX(i);
      if(base>5&&abs(u-eye.x)<2.48&&abs(y-eye.y)<1.66){
        const slide=lidSlide(u,y);
        lids.push(3*i+2,slide);
        for(let k=0;k<=keys;k++)lids.push(socket(u,y+slide*k/keys,base,k/keys));
      }
      if(y>161||y<153||z<2||u>6)continue;
      const v=y-mouth(u/2.18),front=smooth(2,8,z)*smooth(153,154.5,y);
      const edge=1-smooth(.16,2.24,u),mouthZone=bell(v,1.12)*front;
      const lower=smooth(.222,-.222,v);
      const chin=front*(1-smooth(2.4,6,u))*smooth(159.4,157.3,y);
      const drop=front*lower*(edge*(1-smooth(.52,1.56,-v))+.13*bell(u,2.45));
      const lip=mouthZone*edge,round=mouthZone*(1-smooth(1.42,3.98,u));
      // The upper lip lifts slightly; the lower lip rolls down into the jaw.
      // A narrow central interval compresses at rest to form the M/B/P seal.
      // The red lip rolls in toward a recessed vestibule. Keep the wet
      // interior behind the dental arch, including during pursed vowels.
      const inside=bell(v,.16)*front*(1-smooth(1.06,1.96,u));
      oral.push(3*i,.123*lip*(2*lower-1),
        .125*lip*(1-lower)-drop-.76*chin*smooth(.48,1.67,-v),
        -.22*chin-1.16*inside,-.31*x*round,.405*round*(1-.94*inside),
        .151*x*round,.075*bell(u-2,.85)*mouthZone);
    }
    return {neck:Float32Array.from(neck),lids:Float32Array.from(lids),oral:Float32Array.from(oral),
      patch:AtelierMotion.patchFor(geo,neck)};
  }
  function transform({head,neck,tilt,turn},nod){
    const a=head*cos(turn),b=head*sin(turn);
    const m=new T.Matrix4().set(a,0,b,39*tilt,-tilt*a,head,-tilt*b,neck-154*head,-b,0,a,0,0,0,0,1);
    if(nod){
      const rot=new T.Matrix4().makeRotationX(nod);
      rot.setPosition(0,159*(1-cos(nod)),-159*sin(nod));m.multiply(rot);
    }
    return m;
  }
  function bind(geo,portrait,hair,uniforms){
    template=weights(geo);
    const {neck,lids,oral,patch}=template;
    const {position,normal,rest}=geo.attributes,frame=geo.userData.headFrame;
    const p=position.array,base=p.slice(),local=rest.array.slice(),neutral=transform(frame,0).invert();
    const tmp=new T.Vector3();
    for(let k=0;k<neck.length;k+=4){
      if(neck[k+1]<1){const j=3*neck[k];tmp.fromArray(base,j).applyMatrix4(neutral).toArray(local,j)}
    }
    let previous={};
    function pose({turn,nod,blink,jaw,round,wide=0}){
      if(previous.turn===turn&&previous.nod===nod&&previous.blink===blink&&previous.jaw===jaw&&previous.round===round&&previous.wide===wide)return;
      if(blink!==previous.blink){
        const f=blink*keys,k=min(keys-1,Math.floor(f));
        for(let i=0;i<lids.length;i+=keys+3){
          const j=lids[i],a=lids[i+k+2];
          local[j-1]=rest.array[j-1]+blink*lids[i+1];
          local[j]=a+(lids[i+k+3]-a)*(f-k);
        }
        uniforms.blink.value=blink;
      }
      if(jaw!==previous.jaw||round!==previous.round||wide!==previous.wide){
        for(let i=0;i<oral.length;i+=8){
          const j=oral[i];
          local[j]=rest.array[j]+round*oral[i+4]+wide*oral[i+6];
          local[j+1]=rest.array[j+1]+oral[i+1]*(1-jaw)+jaw*oral[i+2]+wide*oral[i+7];
          local[j+2]=rest.array[j+2]+Math.sqrt(jaw)*oral[i+3]+round*oral[i+5];
        }
      }
      const matrix=transform({...frame,turn:frame.turn+turn},nod),m=matrix.elements;
      for(let k=0;k<neck.length;k+=4){
        const j=3*neck[k],w=neck[k+1],x=local[j],y=local[j+1],z=local[j+2];
        p[j]=(1-w)*base[j]+w*(m[0]*x+m[4]*y+m[8]*z+m[12]);
        p[j+1]=(1-w)*base[j+1]+w*(m[1]*x+m[5]*y+m[9]*z+m[13]);
        p[j+2]=(1-w)*base[j+2]+w*(m[2]*x+m[6]*y+m[10]*z+m[14]);
      }
      AtelierShape.smoothNormals(geo,patch);
      for(const attr of [position,normal]){
        attr.needsUpdate=true;
        // Preserve soft-tissue writes in the same frame. Three clears these
        // ranges after upload; cap pending work when the body is hidden.
        if(attr.updateRanges.length>256){attr.clearUpdateRanges();attr.addUpdateRange(0,attr.array.length)}
        else for(const {start,end} of patch.ranges)attr.addUpdateRange(start,end-start);
      }
      portrait.fit(matrix,blink,jaw,round);previous={turn,nod,blink,jaw,round,wide};
    }
    return pose;
  }

  // All drivers feed the same controls, not a baked sequence of meshes.
  // Angles are in degrees; blink, jaw and round are percentages in the UI.
  function controller(hair,request){
    const lag=AtelierMotion.spring(10,.43,.58,1),tip=AtelierMotion.spring(6.7,.38,.81,1);
    const tracks={blink:false,talk:false,turn:false},input=[0,0,0];
    let last=0,prevTurn=0,prevNod=0,started=0,nextBlink=0,once=-Infinity,pose,override={};
    function play(track,on){
      const now=performance.now();
      if(!Object.values(tracks).some(Boolean))started=now;
      if(track==='once')once=now;
      else if(Object.hasOwn(tracks,track)){
        tracks[track]=!!on;
        if(track==='blink')nextBlink=on?now+180:Infinity;
      }
      request();
    }
    function stop(){
      for(const k in tracks)tracks[k]=false;
      once=-Infinity;override={};last=0;lag.clear();tip.clear();request();
    }
    function drive(values){
      // Transient driver values never overwrite the user's pose or history.
      override={};
      for(const k of ['turn','nod','blink','jaw','round','wide'])if(Number.isFinite(values?.[k]))override[k]=values[k];
      request();
    }
    function tick(now,state,speech){
      const t=(now-started)*.001,dt=clamp((now-last)*.001,1/240,.1);
      if(tracks.blink&&now>=nextBlink){once=now;nextBlink=now+2700+Math.random()*2400}
      const ms=now-once;
      const shut=smooth(0,105,ms)*(1-smooth(144,315,ms));
      let turn=state.turn,nod=state.nod,jaw=state.jaw,round=state.round;
      if(tracks.turn){turn+=32*sin(t*1.46)*smooth(0,.36,t);nod+=5.5*sin(t*2.92)}
      if(tracks.talk&&!speech){
        const syllable=t*3.9,beat=syllable%1,i=Math.floor(syllable)%11;
        const pulse=sin(beat*PI)**1.45;
        jaw+=[68,32,78,44,0,51,85,28,47,0,0][i]*pulse;
        round+=[4,27,8,85,0,66,3,12,79,0,0][i]*pulse;
      }
      turn=clamp(override.turn??turn,-45,45)*PI/180;
      nod=clamp(override.nod??nod,-14,14)*PI/180;
      const blink=clamp(max((override.blink??state.blink)*.01,shut));
      jaw=clamp((speech?.jaw??override.jaw??jaw)*.01);
      round=clamp((speech?.round??override.round??round)*.01);
      const wide=clamp((speech?.wide??override.wide??state.wide??0)*.01);
      pose({turn,nod,blink,jaw,round,wide});
      const strength=state.sway*.01;
      if(!last||!strength){lag.clear();tip.clear();prevTurn=turn;prevNod=nod}
      input[0]=turn-prevTurn;input[1]=nod-prevNod;
      const mid=lag.advance(input,dt),end=tip.advance(input,dt);
      hair.move(turn,nod,lag.angle,tip.angle,strength);
      last=now;prevTurn=turn;prevNod=nod;
      if(mid||end||tracks.turn||tracks.talk||ms<315)request();
      else if(tracks.blink)scheduleBlink(nextBlink-now);
    }
    let timer;
    function scheduleBlink(delay){clearTimeout(timer);timer=setTimeout(()=>request(),max(0,delay))}
    return {tracks,play,drive,stop,tick,bind(geo,portrait,uniforms){pose=bind(geo,portrait,hair,uniforms)}};
  }
  return {controller};
})();
