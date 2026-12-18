// Continuous figure, centimetres, +Z faces the viewer. The control cage is built
// once. Two Catmull-Clark passes give exactly the same 96-edge thigh loops as
// the lower-limb templates. No overlapping primitives or hidden joint caps.
window.AtelierFigure=(()=>{
  const T=THREE, {PI,sin,cos,abs,min,max,exp,sqrt,atan2,round}=Math;
  const mix=(x,y,t)=>x+(y-x)*t;
  const smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
  const g=(x,c,r)=>exp(-(((x-c)/r)**2));
  const loop=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  const cut=78, count=96;
  // From the centre line to the greater trochanter. The front flattens
  // obliquely over the hip; the seat has a much lower, rounder turning point.
  // Paired profiles share the side vertex, not the depth of a single oval.
  const pelvicSections=[
    // y, half breadth, anterior and posterior depths (cm)
    [87.9,19.56,[8.45,8.06,9.4,10.16,9.73,8.47,6.77,4.55,2.04,-.58],
                [-8.97,-10.68,-12.31,-12.54,-11.76,-10.2,-8.27,-5.96,-3.4,-.58]],
    [90.4,20.17,[10.48,9.62,9.49,10.12,9.53,8.15,6.34,4.12,1.54,-1.09],
                [-10.9,-12.75,-14.54,-14.83,-13.91,-12.06,-9.67,-6.98,-4.08,-1.09]],
    [93.4,20.31,[10.8,10.33,9.74,9.52,8.77,7.46,5.7,3.51,1.09,-1.48],
                [-11.82,-13.64,-15.39,-15.62,-14.57,-12.61,-10.09,-7.25,-4.37,-1.48]],
    [96.6,19.62,[10.49,10.26,9.8,9.03,8.05,6.68,4.98,3.05,.85,-1.47],
                [-12.01,-13.59,-14.71,-14.48,-13.31,-11.48,-9.23,-6.71,-4.11,-1.47]],
    [99.5,18.24,[10.52,10.35,9.97,9.16,7.91,6.45,4.77,2.97,1.05,-.94],
                [-11.94,-12.53,-12.79,-12.32,-11.12,-9.53,-7.56,-5.52,-3.25,-.94]]
  ];
  function section(r,j){
    const [y,w,front,back]=pelvicSections[r],k=min(j,18-j);
    // Closer control rails on the back keep the sacrum from spreading
    // across the two gluteal volumes during subdivision.
    const rail=j>9?1.44*g(k,1.25,1.39)*smooth(5,2,r):.96*g(k,1.17,1.24)*smooth(4,0,r);
    const x=w*sin(k*PI/18)-rail;
    return [k?x:0,y,(j>9?back:front)[k]];
  }
  function cage(){
    let P=[],F=[];
    // Coordinates, leg row + angular frame, arm influence, nail chart, warmth.
    const add=(x,y,z,row=10,q=0,c=0,arm=0,u=0,v=-5,n=0,w=0)=>P.push([x,y,z,row,q,c,arm,u,v,n,w])-1;
    function strip(a,b,closed=true){
      for(let j=0;j<a.length-!closed;j++){
        const k=(j+1)%a.length;F.push([a[j],a[k],b[k],b[j]]);
      }
    }
    // Only the right half is authored. The midsagittal rail, including the
    // underside of the pelvis, is shared with the reflected half before refining.
    let last;
    for(let r=-2;r<=4;r++){
      const ring=loop(24,i=>{
        const a=(i-6)*PI/12,q=sin(a),c=cos(a),t=smooth(1,5,r);
        const inner=max(0,-q),back=max(0,-c);
        const x=9.65+(8.54+.215*r)*q-t*inner*(.13+.65*c*c);
        const y=cut+r*1.87-.57*t*inner;
        const z=.45+c*(9.34+.15*r)-t*(.49+.99*back)+t*inner*c*.58;
        return add(x,y,z,r,q,c);
      });
      if(last)strip(last,ring);else F.push(ring.slice().reverse());last=ring;
    }
    // Reduce the two round thigh sections to one oval. Reserve six edges
    // for the narrow saddle rather than collapsing both tubes into a pole.
    const bridge=loop(24,i=>{
      const d=min(i,24-i),a=(i-6)*PI/12;
      if(d<3)return add(0,[86.11,86.25,86.73][d],(i>12?[-.56,-3.61,-6.48]:[-.56,2.85,5.99])[d],5,sin(a),cos(a));
      const [x,y,z]=section(0,i-3);
      return add(x,y+(d===3?.56:.19*cos(a)),z,5,sin(a),cos(a));
    });
    strip(last,bridge);last=bridge.slice(3,22);
    // level, half breadth, front, back. Independent rib cage, lumbar curve,
    // scapulae and waist; the shoulder and ear panels are replaced by branches.
    const hull=[
      ...pelvicSections.slice(1),[102.5,16.59,10.57,-10.85],[105.6,15.46,10.54,-9.6],
      [109.1,13.71,10.08,-8.36],[112.6,12.77,9.62,-8.38],[115.9,12.87,9.54,-9.11],
      [119.1,13.28,9.9,-9.99],[122.6,14.04,10.29,-10.83],[125.6,14.33,10.31,-11.21],
      [128.2,14.54,10.13,-11.55],[130.5,14.76,9.95,-11.75],
      [132.5,14.98,9.78,-11.87],[134.6,15.14,9.36,-11.84],[137.1,15.27,8.87,-11.59],
      [139.5,15.54,8.32,-11.18],[141.8,15.89,7.61,-10.51],[144.1,16.29,6.83,-9.54],[146.1,16.48,6.12,-8.35],
      [147.3,12.35,5.38,-7.78],[148.8,8.1,4.76,-7.12],[150.3,5.31,4.64,-6.74],
      [152.4,4.4,4.69,-6.23],[154.1,4.43,4.95,-6.05],
      // Anterior edge turns outward under the mandible. Posterior edge
      // continues upward from the nape to the back of the cranium.
      [154.85,5.05,6.1,-6.22],[154.54,5.42,8.41,-6.72],[154.6,5.98,9.7,-7.81],
      [155.47,6.05,10.03,-8.8],[156.82,6.34,10.15,-9.63],[158.3,6.77,10.35,-10.13],
      [159.85,7.23,10.23,-10.55],[161.1,7.60,10.03,-10.89],[162.25,7.80,10.04,-11.04],
      [163.5,7.90,10.06,-11.14],[164.8,7.90,10.02,-11.21],[166,7.90,10.14,-11.26],
      [167.25,8.09,10.17,-11.28],[168.68,8.29,10.09,-11.16],[170.42,8.41,9.79,-10.89],
      [172.38,8.23,9.15,-10.29],[174.28,7.62,8.11,-9.31],[176.06,6.43,6.58,-7.82],
      [177.46,4.79,4.79,-5.91],[178.34,2.99,2.78,-3.77],[178.74,1.4,1.04,-1.99]
    ];
    const trunk=[];
    const panels=[[14,20,7,11],[32,37,8,10]];
    hull.forEach(([y,w,f,b],r)=>{
      const ring=loop(19,j=>{
        if(panels.some(([lo,hi,l,h])=>r>lo&&r<hi&&j>l&&j<h))return -1;
        if(r<4)return add(...section(r+1,j),6+r);
        const a=j*PI/18,c=cos(a),q=sin(a),front=max(0,c),back=max(0,-c);
        let x=j===18?0:w*q,z=(f+b+(f-b)*c)*.5,h=y;
        if(r>=14&&r<=20){
          const dy=(r-14)/6,k=g(j,9,2.28);
          x+=k*(-.66+.65*dy);h+=k*(.96-1.28*dy);
          z+=1.13*(g(j,7,1.26)-g(j,11,1.26))*(.65+.35*sin(dy*PI));
        }
        if(r>=19&&r<=23)h-=g(r,20.8,1.49)*(front*2.67-back*.6);
        if(r>=25){
          const jaw=g(r,28.4,2.79);
          h+=jaw*(3.24*q*q+3.9*back)+1.55*back*g(r,32,4);
          x*=1-.34*jaw*front*front-.10*g(r,29.35,2.84);
          z+=.93*front*q*q*g(h,163.8,5.2);
        }
        return add(j===0||j===18?0:x,h,z,6+r);
      });
      for(let j=0;j<18;j++){
        if(panels.some(([lo,hi,l,h])=>r>lo&&r<=hi&&j>=l&&j<h))continue;
        F.push([last[j],last[j+1],ring[j+1],ring[j]]);
      }
      trunk.push(ring);last=ring;
    });
    // Walk an opening from its bottom midpoint, up its anterior edge.
    function border(rows,lo,hi,left,right){
      const ids=[],mid=(left+right)/2;
      for(let j=mid;j>left;j--)ids.push(rows[lo][j]);
      for(let r=lo;r<hi;r++)ids.push(rows[r][left]);
      for(let j=left;j<right;j++)ids.push(rows[hi][j]);
      for(let r=hi;r>lo;r--)ids.push(rows[r][right]);
      for(let j=right;j>mid;j--)ids.push(rows[lo][j]);
      return ids;
    }
    // The auricle grows directly out of the 14-edge opening.
    let ear=border(trunk,...panels[1]);
    const rim=[[.38,-2.95],[1.02,-2.76],[1.11,-1.86],[.82,-.93],[1.13,.06],
      [1.32,1.48],[.85,2.66],[-.26,3.14],[-1.47,2.99],[-2.06,2.06],
      [-2.02,.64],[-1.62,-.74],[-1.02,-1.95],[-.39,-2.84]];
    // Radius, lateral projection, front cartilage mask, local blood flow.
    for(const [r,x,face,w] of [[.72,8.22,0,.24],[.86,8.62,0,.26],[1,8.85,0,.35],
      [1.035,9.17,0,.41],[.969,9.48,.1,.34],[.862,9.56,.1,.27],[.795,9.28,.34,.47],
      [.77,9.08,.66,.51],[.69,9.12,1,.32],[.55,9.15,1,.29],[.4,9.09,1,.34],
      [.25,9.04,1,.41],[.13,9.03,1,.43]]){
      const ring=loop(14,i=>{
        const z=mix(.09,rim[i][0],r),v=mix(-.24,rim[i][1],r);
        const lobe=smooth(-1.3,-2.58,v),root=smooth(.46,1.21,z)*g(v,0,1.52);
        const width=x-.36*z+.052*v-.22*root-lobe*(.28+.39*(x-9));
        return add(width,163.23+v,z,10,0,0,0,0,-5,face,w);
      });
      strip(ring,ear);ear=ring;
    }
    F.push(ear.slice().reverse());
    // Arm cross sections: centre, radii and longitudinal slope of the deltoid.
    let prev=border(trunk,...panels[0]);
    const arm=[
      [17.58,138.92,-1.27,2.49,5.35,6.03],[18.93,137.72,-1.3,3.46,5.74,5.67],
      [19.91,135.87,-1.39,4.13,5.54,4.51],[20.51,133.05,-1.49,4.26,5.18,2.51],
      [21.14,129.65,-1.56,4.18,4.84,1.22],[21.86,125.94,-1.75,3.95,4.73,.88],
      [22.51,122.23,-2.13,3.67,4.48,.65],[23.27,118.7,-2.64,3.39,3.76,.43],
      [23.82,116.26,-2.94,3.27,3.46,.31],[24.07,114.84,-2.85,3.36,3.53,.34],
      [24.34,112.87,-2.42,3.46,3.63,.3],[24.78,109.57,-1.82,3.61,3.94,.33],
      [25.25,106.08,-1.07,3.45,3.82,.32],[25.88,101.74,.03,2.97,3.5,.31],
      [26.48,97.19,1.19,2.42,3.07,.28],[26.91,93.54,2.1,1.99,2.8,.16],
      [27.08,91.86,2.59,1.91,2.85,.09],[27.12,90.68,2.92,1.74,2.77,.02]
    ];
    const twist=.52, cs=cos(twist),sn=sin(twist);
    function palm(x,y,z,u,v,n,w=0){
      return add(27.12+x*cs-z*sn,y,2.92+z*cs+x*sn,10,0,0,1,u,v,n,w);
    }
    for(const [cx,cy,cz,rx,rz,slope] of arm){
      const ring=loop(20,i=>{
        const a=PI*(i-5)/10,q=sin(a),c=cos(a),t=twist*smooth(114,91,cy);
        let x=rx*q,z=rz*c;
        z+=.35*g(cy,125,4.1)*max(0,c)**2-.56*g(cy,116,1.87)*max(0,-c)**3;
        x+=.24*g(cy,91.86,1.28)*g(q,.65,.37)*max(0,-c);
        return add(cx+cos(t)*x-sin(t)*z,cy+slope*q,cz+cos(t)*z+sin(t)*x,10,0,0,1,0,-5,0,.25*g(cy,116,2.4));
      });
      strip(ring,prev);prev=ring;
    }
    // Wrist to metacarpals. A radial panel is routed into the thumb; the
    // remaining four digits share three narrow web rails with the palm.
    prev=loop(20,i=>prev[(i+15)%20]);
    const hands=[];
    [[89.65,1.74,3.13],[88.34,1.88,3.55],[86.71,1.82,3.76],[85.12,1.67,3.77],[83.68,1.48,3.73],[82.11,1.27,3.66],[81.27,1.19,3.55]].forEach(([y,w,l],r)=>{
      const ring=loop(20,i=>{
        if(r===2&&i>8&&i<12)return -1;
        const j=i<=10?i:20-i,a=PI*(j-5)/10,t=smooth(2,6,r);
        const z=l*mix(sin(a),max(-1,min(1,(j-5)/4)),t);
        const x=(i<=10?-1:1)*w*mix(cos(a)**.78,j===0||j===10?0:j===1||j===9?.69:j%2?.87:1,t);
        return palm(x-.29*g(j,8,2.8)*g(r,2,1.77),y+t*(.95*g(j,1,2.42)+.14*g(j,9,2)),z+.24*(90-y),0,-5,0,.13);
      });
      for(let i=0;i<20;i++){
        if((r===2||r===3)&&i>=8&&i<12)continue;
        const j=(i+1)%20;F.push([prev[i],ring[i],ring[j],prev[j]]);
      }
      hands.push(ring);prev=ring;
    });
    let th=border(hands,1,3,8,12);
    // Palm rows descend, so this opening has the opposite winding to an ear.
    for(const [x,y,z,w] of [[-.66,86.45,5.22,1.3],[-1.03,85.58,5.84,1.21],[-1.36,84.16,6.43,1.01],[-1.61,83.23,6.82,1.05],[-1.85,82.37,7.02,.93],[-2.08,81.27,7.09,.96],[-2.27,80.42,7.06,.85],[-2.38,79.9,6.99,.53],[-2.4,79.73,6.95,.21]]){
      const ring=loop(12,i=>{
        const a=i*PI/6,q=sin(a),c=cos(a),k=smooth(87,82,y);
        return palm(x-w*q,y+w*c*(.81-k*.72),z+.6+w*c*(.18+.82*k),-q*1.57,(81.35-y)/.78,c,.27);
      });
      strip(th,ring);th=ring;
    }
    F.push(th);
    const web=[prev[0],...loop(3,i=>palm(-.13,80.86+(i===0?.38:0),.39+1.77*i,0,-5,0,-.29)),prev[10]];
    const digits=[[-.64,5.51,.708,-.64],[1.08,7.04,.799,-.27],[2.88,7.89,.841,.13],[4.66,7.46,.8,.65]];
    digits.forEach(([zc,len,width,spread],k)=>{
      const j=2*k+1;
      let root=[web[k],prev[j],prev[j+1],prev[j+2],web[k+1],prev[18-j],prev[19-j],prev[20-j]];
      for(const [t,w] of [[.105,1.01],[.21,.985],[.34,.94],[.43,1.01],[.51,.943],[.63,.855],[.71,.91],[.78,.875],[.866,.874],[.937,.78],[.989,.52],[1.013,.19]]){
        const ring=loop(8,i=>{
          const a=(i-2)*PI/4,q=sin(a),c=cos(a),r=width*w*1.105;
          const x=-.08-(2.26-k*.36)*t*t-.33*t-r*c*1.1;
          const y=81.22+(k===0?.72:0)-len*t+r*c*.42*t;
          return palm(x,y,zc+spread*t+1.03*t+q*r,q*1.62,(t-.842)/.084,-c,.19+.19*g(t,.42,.07));
        });
        strip(ring,root);root=ring;
      }
      F.push(root.slice().reverse());
    });
    const mirror=P.map((p,i)=>p[0]===0?i:add(-p[0],...p.slice(1)));
    const top=last.concat(last.slice(1,-1).reverse().map(i=>mirror[i]));
    F=F.concat(F.map(f=>f.map(i=>mirror[i]).reverse()));F.push(top);
    for(let i=0;i<2;i++)({P,F}=AtelierShape.refine(P,F));
    const mask=refineFace(P,F);
    return refineFace(mask.P,mask.F,true);
  }

  // Subdivide only the facial mask. Share each run of thirds with its neighbour;
  // the even-sided transition cells fan into quads, preserving the welded skin.
  function refineFace(P,F,detail=false){
    const size=P.length,edges=new Map(),out=[],boundary=[];
    const key=(a,b)=>min(a,b)*size+max(a,b);
    function between(a,b,t){return P.push(P[a].map((x,j)=>mix(x,P[b][j],t)))-1}
    function thirds(a,b){
      const k=key(a,b);
      if(edges.has(k))return edges.get(k).slice().reverse();
      const pair=[between(a,b,1/3),between(a,b,2/3)];edges.set(k,pair);return pair;
    }
    for(const f of F){
      // Sub-millimetre cells at the folds, without multiplying the cranium.
      if(!f.every(i=>{
        const [x,y,z]=P[i];
        if(detail)return z>6.3&&((abs(x)<2.78&&y>156.83&&y<162.56)||
          (abs(x)>1&&abs(x)<5.24&&y>164.08&&y<166.65));
        return y>155.9&&y<169&&z>5.4;
      })){
        if(f.some(i=>P[i][1]>155&&P[i][1]<170&&P[i][2]>4))boundary.push(f);
        else out.push(f);
        continue;
      }
      const [a,b,c,d]=f,left=thirds(d,a),right=thirds(b,c);
      const row=(i,j)=>[i,between(i,j,1/3),between(i,j,2/3),j];
      const grid=[[a,...thirds(a,b),b],row(left[1],right[0]),row(left[0],right[1]),[d,...thirds(c,d).slice().reverse(),c]];
      for(let k=1;k<4;k++)for(let j=1;j<4;j++){
        const lo=grid[k-1],hi=grid[k];out.push([lo[j-1],lo[j],hi[j],hi[j-1]]);
      }
    }
    for(const f of boundary){
      const ring=[];
      f.forEach((a,i)=>{
        const b=f[(i+1)%4];ring.push(a);
        if(edges.has(key(a,b)))ring.push(...thirds(a,b));
      });
      if(ring.length===4){out.push(f);continue}
      const center=P.push(P[f[0]].map((_,j)=>f.reduce((sum,i)=>sum+P[i][j],0)/4))-1;
      for(let j=0;j<ring.length;j+=2)out.push([ring[j],ring[j+1],center,ring[(j+ring.length-1)%ring.length]]);
    }
    return {P,F:out};
  }

  // The eye socket and the separate globe use the same ellipsoid. The slope
  // follows the receding plane of the temples on either side of the nose.
  const eye={x:3.115,y:165.42,half:1.58,z:9.36,rx:2.44,ry:2.05,rz:1.50,slope:.425};
  function globe(x,y){
    const q=((x-eye.x)/eye.rx)**2+((y-eye.y)/eye.ry)**2;
    return eye.z-eye.slope*(x-eye.x)+eye.rz*(sqrt(max(0,1-q))-1);
  }
  function lids(t){
    const arc=max(0,1-t*t),corner=eye.y-.20+.129*t,S=eye.ry/2.05;
    return [corner+.80*S*arc**.9*(1-.18*t),corner-.33*S*arc**1.09*(1-.3*t)];
  }
  // Slide the skin itself over the cornea. Spread the compression over the
  // whole fissure so the two margins meet without folding triangles over.
  function lidSlide(x,y){
    const t=(x-eye.x)/eye.half,[a,b]=lids(t),centre=.5*(a+b);
    return -.285*(a-b)*g(y,centre,.815);
  }
  // Roll the skin continuously around the two margins. Keep the orbital
  // sulcus behind the upper fold and a slight convex pad under the lashes.
  function socket(x,y,z,blink=0){
    const t=(x-eye.x)/eye.half;
    if(abs(t)>1.68||abs(y-eye.y)>1.65)return z;
    const [a,b]=lids(max(-1,min(1,t))),arc=max(0,1-t*t);
    const high=a-.86*blink*(a-b),low=b+.14*blink*(a-b);
    const outside=max(0,(abs(t)-1)*eye.half),h=y-(high+low)*.5,upper=h>0;
    const d=sqrt(h*h+outside*outside+.00024)-.5*(high-low);
    const edge=globe(x,y);
    const roll=.15*g(d,.105,.194)+.095-(.34-.24*smooth(.74,1,blink))*smooth(.102,-.098,d);
    const fold=upper?-.045*g(d,.272,.082)+.093*g(d,.469,.246):.054*g(d,.324,.209)-.033*g(d,.565,.197);
    const radius=upper?1.04:.955;
    const arch=mix(z,edge+roll,smooth(radius,.063,d))+fold*arc**.73;
    const open=mix(z,max(arch,edge+.113*smooth(0,.15,d)-.23*smooth(.12,-.045,d)),1-smooth(.76,1.02,d));
    // A closed lid is one rounded surface, not two open rims pinched together.
    const shut=y-mix(b,a,.14),mask=smooth(1.22,.65,abs(t));
    const dome=edge+.171+.068*g(shut,.33,.47)-.043*g(shut,0,.053)-.024*g(shut,.72,.16);
    const lid=mix(z,dome,smooth(1.22,.16,abs(shut))*smooth(1.51,.91,abs(t)));
    return mix(open,lid,smooth(.69,1,blink)*(.74+.26*mask));
  }
  function mouth(t){return 158.51+.054*g(abs(t),.31,.19)-.033*g(abs(t),.77,.16)}
  function opening(t){return .161*g(t,0,.49)}
  // Bone, cheek pads, orbital folds, nasal cartilage and the oral vestibule.
  function portrait(x,y){
    const u=abs(x),dx=(u-eye.x)/1.67,dy=y-eye.y-.105*dx;
    let h=-.25*g(y,165.32,1.38)+.25*g(y,168.7,2.41);
    h+=.68*g(u,4.14,2.51)*g(y,162.69,1.95)+.30*g(u,5.12,1.68)*g(y,163.73,1.33);
    h-=.12*g(dx,0,1.22)*g(dy,0,1.29);
    h+=.28*g(u,3.29,2.44)*g(y,167.2,.97);
    // Radix, bridge, paired domes and the return under each ala.
    h+=.84*g(x,0,1.075)*g(y,163.21,2.57)+.19*g(x,0,.658)*g(y,162.25,1.62);
    h+=.92*g(x,0,1.053)*g(y,161.54,.894)+.24*g(x,0,.422)*g(y,160.83,.453);
    h+=.60*g(u,1.124,.50)*g(y,161.26,.612)-.305*g(u,.86,.301)*g(y,160.835+.14*(u-.86)-.74*(u-.86)**2,.147);
    h-=.115*g(u,1.684-.19*(y-161.21)**2,.178)*g(y,161.25,.602)+.091*g(u,1.26,.42)*g(y,160.61,.223);
    h+=.292*g(x,0,2.51)*g(y,159.29,1.76)+.083*g(u,.413,.225)*g(y,159.91,.625);
    // Lip volumes share vertices with the face, including the cupid's bow,
    // vermilion border and corners. Recess the narrow opening behind both rolls.
    const t=u/2.18,l=y-mouth(t),w=max(0,1-t*t),gap=opening(t);
    const top=.358+.098*g(t,.28,.22);
    h+=w**1.31*(.64*g(l,top*w**.41,.392)+.76*g(l,-.498*w**.42,.525));
    h-=.38*g(t,0,.61)*g(l,0,.153+gap*.55)+.103*g(u,2.17,.285)*g(l,0,.234);
    h-=.158*g(x,0,1.74)*g(y,157.01,.459);
    return h+.233*g(x,0,1.98)*g(y,155.99,.845);
  }

  function sculpt(p){
    let [x,y,z,row,q,c,arm]=p;
    const u=abs(x);
    if(arm>.2||y<80)return;
    // Lower the centre of the saddle slightly to round out its turn under
    // the pelvis. Fade before the two independently rigged leg sections.
    if(y<93)p[1]-=.68*g(x,0,1.52)*g(y,86.68,2.18)*g(z,3.55,6.89)*smooth(83.5,86,y);
    if(y>153.6){
      p[0]*=1-.044*g(y,159.2,3.65)-.056*g(y,162.79,3.5)+.036*g(y,158.37,2.46)*smooth(1,4.5,z);
      if(p[9]>0&&u>7&&z<2){
        // Bifurcated antihelix, conchal bowl, tragus and notch. Sculpt after
        // subdivision so the folds share normals with the back and rim.
        const v=y-163.23,arch=-.89-.17*v+.19*v*v;
        const stem=g(z,arch,.28)*g(v,-.16,1.41);
        const fork=g(v,.93-.33*z,.22)*g(z,-.43,.73);
        const ridge=g(z,-.65-.41*v,.24)*g(v,1.14,.85);
        const bowl=g(v,-.24,.83)*g(z,.08,.61),canal=g(v,-.37,.34)*g(z,.34,.31);
        const tragus=g(z,.665,.26)*g(v,-.41,.39),lower=g(z,-.27,.38)*g(v,-1.12,.36);
        const curl=g(v,.31+.29*z,.18)*g(z,.38,.47);
        p[0]+=Math.sign(x)*p[9]*(.43*stem+.31*fork+.26*ridge+.57*tragus+.33*lower+.3*curl-.45*bowl-.4*canal);
        p[10]+=p[9]*(.3*bowl+.46*canal-.15*stem);
      }
      if(z<4)return;
      p[2]+=portrait(p[0],y)*smooth(4,7.4,z);
      if(z>6.1){
        if(y>163&&y<168)p[7]=p[2]; // orbital surface before the moving lid folds
        p[2]=socket(abs(p[0]),y,p[2]);
      }
    }else if(z>0){
      const mask=smooth(0,6,z);
      const collar=142.29+.27*u-.008*u*u;
      // Follow the adductor up into the pelvis. The crease starts almost
      // vertical and fans out as the obliques take over from the inner thigh.
      const rise=max(0,y-86.5),inset=2.43+.22*rise+.058*rise*rise;
      const crease=g(y,90.45,4.98)*smooth(84,87.5,y);
      let h=-.53*crease*g(u,inset,.94+.093*rise);
      h+=.55*g(u,6.85,3.84)*g(y,87.45,4.19)+.24*g(u,12.65,3.7)*g(y,91.56,4.84);
      h+=.31*g(u,11.54,2.45)*g(y,101.38,2.63)-.19*g(u,9.02,2.03)*g(y,104.1,3.96);
      h+=1.08*g(y,102.22,5.93)*g(x,0,7.34)-.11*g(y,96.3,2.52)*g(x,0,5.61);
      h+=.86*g(y,90.35,3.64)*g(x,0,3.11)-.48*g(x,0,.57)*g(y,107.67,.76);
      h-=.12*g(x,0,.69)*g(y,116,6)+.22*g(u,6.59+.14*(y-115),.89)*g(y,115,6.1);
      h+=.28*g(y,120.9+u*.34,1.94)*g(u,6,5);
      h+=.43*g(y,collar,.51)*g(u,6.95,6.11)-.55*g(x,0,1.21)*g(y,143.72,1.55);
      h+=.27*g(u,1.47+(y-144)*.29,.5)*g(y,148.01,4.65);
      p[2]+=h*mask;
    }else{
      const back=smooth(-1,-6,z);
      // Wrap the seat over the top of the hamstrings, rounding the lower
      // plane down towards the centre while leaving the outer thigh smooth.
      const fold=85.82+.031*(u-5.65)**2;
      const roll=g(u,6.76,5.31)*smooth(0,2.88,u);
      p[1]-=.84*back*roll*g(y,87.65,3.07)*smooth(83,86.7,y);
      p[2]+=back*(.51*g(x,0,1.18)*g(y,120,19)+1.28*g(x,0,1.16)*g(y,92.89,5.79)
        +roll*(.43*g(y,fold,1.14)-.91*g(y,fold+2.95,2.69))
        -.56*g(u,8.19,5.36)*g(y,94.5,4.53)+.45*g(x,0,3.67)*g(y,100.03,4.98)
        -.65*g(u,6.49,3.35)*g(y,135,6.26)-.34*g(u,3.21,1.99)*g(y,114,11)
        +.32*g(u,4.57,.82)*g(y,101.35,1.1));
    }
  }
  // Compile the welded topology once. Chart lookups use the parametric leg
  // section, not the world Y coordinate, which differs for each bent knee.
  const angle=t=>(round(count*t)+count)%count;
  function compile(pair){
    const {P,F}=cage(),index=[],keep=[],rings=new Map(),ids=new Int32Array(P.length);
    const {uv}=pair[0].body.attributes,legIds=new Int32Array(uv.count).fill(-1);
    for(let i=0;i<uv.count;i++){
      const y=uv.getY(i);
      if(y<=cut){legIds[i]=keep.length;keep.push(i)}
      if(y<cut||y>100)continue;
      if(!rings.has(y))rings.set(y,new Uint32Array(count));
      rings.get(y)[angle(uv.getX(i)-.5)]=i;
    }
    const rows=[...rings.keys()].sort((a,b)=>a-b),seam=rings.get(cut);
    pair.forEach(({body},side)=>{
      const src=body.index.array,offset=side*keep.length;
      for(let i=0;i<src.length;i+=3){
        const a=legIds[src[i]],b=legIds[src[i+1]],c=legIds[src[i+2]];
        if(a>=0&&b>=0&&c>=0)index.push(a+offset,b+offset,c+offset);
      }
    });
    const legCount=index.length/2,upper=[];
    P.forEach((p,i)=>{
      const [x,y,z,row,q,c]=p;
      const j=angle(atan2(q,c)/(2*PI));
      if(row===0)ids[i]=legIds[seam[j]]+(x>0?keep.length:0);
      else if(row>0){
        ids[i]=2*keep.length+upper.length;
        sculpt(p);p.push(j);upper.push(p);
      }
    });
    for(const f of F){
      if(f.some(i=>P[i][3]<0))continue;
      const [a,b,c,d]=f.map(i=>ids[i]);index.push(a,b,c,c,d,a);
    }
    const n=2*keep.length+upper.length,rest=new Float32Array(3*n),features=new Float32Array(4*n),tex=new Float32Array(2*n);
    pair.forEach(({body},side)=>{
      const a=body.attributes;
      keep.forEach((i,k)=>{
        const j=k+side*keep.length;
        rest.set(a.rest.array.subarray(i*3,i*3+3),j*3);
        tex.set(a.uv.array.subarray(i*2,i*2+2),j*2);
        features.set(a.features.array.subarray(i*4,i*4+4),j*4);
      });
    });
    upper.forEach((p,k)=>{
      const j=k+2*keep.length;
      rest.set(p.slice(0,3),j*3);features.set(p.slice(7,11),j*4);
      tex[2*j]=.5+atan2(p[4],p[5])/(2*PI);tex[2*j+1]=110;
    });
    // Both legs start in a local chart. Unroll those charts onto the first
    // shared thigh loop once, in centimetres, so skin never slides in a pose.
    const dermis=new Float32Array(4*n);
    for(let i=0;i<n;i++){
      const k=3*i,j=4*i,lower=i<2*keep.length;
      let x=rest[k],y=rest[k+1],z=rest[k+2];
      if(lower){
        const a=(tex[i*2]-.5)*2*PI,weight=smooth(67,78,y);
        x=(i<keep.length?-1:1)*mix(x+9.65,9.65+8.54*sin(a),weight);
        z=mix(z,.45+9.34*cos(a),weight);
      }
      dermis[j]=x;dermis[j+1]=y;dermis[j+2]=z;
      dermis[j+3]=lower?0:upper[i-2*keep.length][6];
    }
    return {upper,keep,rest,dermis,features,tex,index:new Uint32Array(index),rows,rings,legCount};
  }

  // Measure the footprint along the ribs, not in a flat front projection.
  // A broad upper slope, a round lower pole and a free outer edge share a
  // tangent with the torso at the root. Carry skin down AND out as it fills.
  function breast(x,y,z,arm,b){
    const lateral=abs(x)-7.87;
    const dx=lateral+.071*max(0,lateral)**2+.076*max(0,5.5-z)**2;
    const dy=y-129.76-.055*dx;
    const rx=dx<0?6.89+1.04*b:9.7+1.65*b;
    const ry=dy<0?5.94+2.53*b:13.8;
    const r2=(dx/rx)**2+(dy/ry)**2;
    if(r2>=1)return;
    const upper=smooth(-1,6,dy),outer=smooth(-4,6,dx);
    const w=(1-r2)**3*(1+(2.03-1.49*upper)*r2+(2.39-2.2*upper)*r2*r2)*smooth(0,1,abs(x))*(1-smooth(0,.5,arm));
    const projection=.16+b*(13.48-2.94*b);
    const spread=b*(.53+.29*dx+.58*outer);
    const drop=b*(.65+1.92*b)-b*dy*(.4+.25*smooth(0,-5,dy)-.38*smooth(0,9,dy));
    return [spread*w,-drop*w,(projection+b*.27*dx)*w,w];
  }

  let template,eyeSig="";
  function applyEye(s){
    const sig=[s.eyeX??50,s.eyeY??50,s.eyeZ??50,s.eyeSize??50].join(",");
    if(sig===eyeSig)return;
    eyeSig=sig;
    const dx=((s.eyeX??50)-50)/50,dy=((s.eyeY??50)-50)/50,dz=((s.eyeZ??50)-50)/50;
    const k=1+((s.eyeSize??50)-50)/50*.30;
    eye.x=3.115+dx*.45;eye.y=165.42+dy*.45;eye.z=9.36+dz*.55;
    eye.half=1.58*k;eye.rx=2.44*k;eye.ry=2.05*k;eye.rz=1.50*k;
    template=null;
  }
  function build(pair,s){
    applyEye(s);
    if(!template)template=compile(pair);
    const {keep,upper,rest,dermis,features,tex,index,rows,rings,legCount}=template;
    const geo=new T.BufferGeometry(),pos=new Float32Array(rest.length),uv=tex.slice();
    const norm=k=>((s[k]??50)-50)*.02;
    const length=1+.0975*norm('length'),bulk=norm('full'),thigh=norm('thigh');
    const legWidth=1+.212*bulk+.186*thigh,shoulder=norm('shoulders'),waist=norm('waist');
    const bustSize=(s.bust??50)*.01;
    // +X is the form's left. Use the same transverse scale on the joined
    // thigh loops and the garment, including the highest stocking setting.
    const sides=['R',''].map(suffix=>{
      const key=s.linkedHips===false?suffix:'';
      const width=1+.181*bulk+.049*thigh+.158*norm('hipWidth'+key);
      const flank=.34*smooth(.16,.47,abs(width-(1+.129*bulk+.189*waist)));
      return {width,flank,seat:norm('seat'+key)};
    });
    const breadthAt=(y,width)=>mix(legWidth,width,smooth(66,94,y));
    const depthAt=y=>1+.167*bulk+mix(.141,.041,smooth(73,97,y))*thigh;
    const head=1+.115*norm('head'),arms=norm('arms'),chest=norm('chest'),reach=norm('reach');
    const tall=norm('torso')*6,extra=s.style===5?0:.85*max(0,s.hem-81);
    const anchor=(pair[0].knee[1]+pair[1].knee[1])*.5+39*length;
    const hips=anchor,neck=hips+64+tall;
    const swing=[-.049,0,.093,-.055][s.pose],tilt=[.023,0,-.052,.035][s.pose];
    const armSpread=norm('spreadArms');
    // Both bent legs converge on the same pelvic frame well before the
    // saddle. Correct the garment along with the skin. Longer stocking charts
    // compress along the thigh instead of adding height to the skeleton.
    const thighLevel=v=>v-extra*smooth(61,91,v);
    const leg=pair.map(({body,fabric,side},i)=>{
      for(const surface of [body,fabric]){
        if(surface===fabric&&s.style===5)continue;
        const {uv,position}=surface.attributes,p=position.array;
        for(let k=0;k<uv.count;k++){
          const v=uv.getY(k);if(v<=61)continue;
          const h=thighLevel(v),t=smooth(61,82,h);
          const a=(uv.getX(k)-.5)*2*PI,q=sin(a),c=cos(a);
          const ease=smooth(78,87,h),stretch=surface===fabric?.092:0;
          const edge=s.hem-v+.72*c+.32*q;
          const pinch=s.style===5?1:1-.018*g(edge,1.47,2.24)+.012*g(edge,-1.23,1.31);
          const rx=(8.46+(h-78)*.114)*pinch;
          const rz=(9.24+(h-78)*.08)*pinch;
          const inner=max(0,-q);
          const X=side*((9.65+q*rx-ease*inner*(.13+.65*c*c))*breadthAt(h,sides[i].width)+q*stretch);
          const Z=(.45+c*rz-ease*(.49+.99*max(0,-c)-inner*c*.58))*depthAt(h)+c*stretch;
          const Y=hips+(h-90)*length-.57*ease*inner;
          const j=3*k;p[j]=mix(p[j],X*cos(swing)+Z*sin(swing),t);
          p[j+1]=mix(p[j+1],Y+tilt*X,t);p[j+2]=mix(p[j+2],Z*cos(swing)-X*sin(swing),t);
        }
      }
      if(s.style!==5){
        AtelierShape.smoothNormals(fabric);
        const data=fabric.userData;
        for(const [key,name] of [['base','position'],['normals','normal'],['weft','weft']])data[key].set(fabric.attributes[name].array);
      }
      const p=body.attributes.position.array;
      for(let k=0;k<keep.length;k++){
        const a=keep[k]*3,b=(k+i*keep.length)*3;
        pos[b]=p[a];pos[b+1]=p[a+1];pos[b+2]=p[a+2];
      }
      return p;
    });
    // Sparse motion records: vertex, breast, seat/thigh, abdomen. Taper to
    // zero before the fitted cuff, centre-line attachments and bony landmarks.
    const join=s.style===5?cut:max(cut,thighLevel(s.hem+.84)),soft=[];
    for(let k=0;k<upper.length;k++){
      const [x,y,z,row,q,c,a,u,v,n,w,j]=upper[k],i=k+keep.length*2,d=x<0?-1:1;
      const {width,flank,seat}=sides[+(x>0)];
      const armY=mix(y,139,a),waistT=g(armY,113,9.5);
      const pelvis=1-smooth(92,114,armY)*(1-flank*waistT*smooth(0,10,abs(x)));
      // Ease the rib expansion through the axilla without bending the arm.
      const ribs=smooth(114,126,y)*(1-smooth(130,145,y))*(1-smooth(13,22,abs(x)));
      const shoulderT=smooth(117,132,armY)*(1-smooth(145,151,armY));
      const headT=smooth(150,155,y),upperT=smooth(96,130,armY);
      const breadth=mix(1+.129*bulk+.189*waist*waistT+.08*shoulder*shoulderT+.105*chest*ribs,breadthAt(y,width),pelvis);
      const depth=mix(1+.142*bulk+.14*waist*waistT+.093*chest*ribs,depthAt(y),pelvis);
      let X=x*mix(breadth,head,headT),Z=z*mix(depth,head,headT);
      let Y=hips+(y-90)*mix(length,1,smooth(85,100,y))+tall*upperT+headT*(y-154)*(head-1);
      if(a<.5&&z>0&&y>120&&y<144){
        const lobe=breast(x,y,z,a,bustSize);
        if(lobe){
          const [out,down,forward,weight]=lobe;
          X+=d*out*breadth;Y+=down;Z+=forward*(1+.115*bulk+.039*chest);
          soft.push(i,weight*smooth(0,4.8,abs(x)),0,0);
        }
      }else if(!a&&y<119){
        const ax=abs(x),back=smooth(-.7,-9,z);
        // Distribute fullness across both planes of the gluteus, preserving
        // the sacral groove and blending into the hamstrings below the fold.
        const pad=back*smooth(83.5,91,y)*(1-smooth(93,107,y))*g(ax,8.6,10.5)*g(y,92.4,14);
        const fullness=seat*pad*smooth(0,5.8,ax);
        // A smaller seat compresses the posterior depth instead of pushing
        // the middle of each cheek through the surrounding surface.
        const compress=min(0,seat)*.38*(-z-7.9)*smooth(-7.9,-10.9,z)*smooth(83.5,87,y)*(1-smooth(96,108,y))*smooth(0,3.8,ax);
        Z-=(3.42*max(0,fullness)+compress+.32*pad)*(1+.14*bulk);
        X+=d*.64*fullness*smooth(7,14,ax);
        Y+=.105*(y-93)*fullness;
        const rear=back*smooth(2,8.6,ax)*g(ax,9,10)*g(y,92.4,9.3);
        const side=smooth(11,18,ax)*g(y,90,11.5);
        const quad=smooth(3,8,z)*smooth(3,7,ax)*g(ax,10,7)*g(y,85,7.6);
        const tissue=(rear*(.88+.26*seat)+.32*side+.26*quad)*smooth(join+.85,90,y)*(1-smooth(98,108,y));
        const belly=smooth(95,104,y)*(1-smooth(105,119,y))*smooth(-5,8,z);
        if(tissue+belly>0)soft.push(i,0,tissue,belly);
      }
      if(a>0){
        const t=max(0,139-y),drift=smooth(0,57,t),palm=smooth(89,80,y);
        const axis=19.4+min(1,t/49)*7.72;
        const offset=1.6*bulk+shoulder*1.94;
        // Short torsos and long arms put the thick part of the forearm at
        // hip height. Reach clearance at that height, not only at the wrist.
        const guard=smooth(134,95,y+tall-t*reach*.078);
        const safe=(max(width,breadthAt(80,width))-1)*20.25-1.45+.8*arms+.45*bulk+abs(swing)*22;
        const ax=axis+max(mix(offset,safe,guard),offset+drift*armSpread*(armSpread<0?3.2:7.5));
        const az=-1.6-1.19*g(y,115,8)+min(1,max(0,(115-y)/25))*4.54+palm*1.91;
        const radius=1+(.14*bulk+.194*arms)*(1-.63*palm)*smooth(138,118,y);
        const free=a*smooth(134,118,y);
        X=mix(X,d*(ax+(abs(x)-axis)*radius),free);
        Z=mix(Z,az+(z-az)*radius+drift*d*swing*37,free);
        Y-=free*t*reach*.078;
      }
      const turn=swing*(1-2*smooth(90,145,armY))+smooth(146,154,y)*((s.turn??0)*PI/180+swing*.53);
      const dx=cos(turn)*X+sin(turn)*Z,dz=cos(turn)*Z-sin(turn)*X;
      X=dx+tilt*39*upperT;Z=dz;Y+=tilt*dx*(1-2*upperT);
      if(row<5){
        // Sample the corresponding posed loop, including the correction made
        // by fitPair. At high hems reserve a longer untouched stocking region.
        const h=cut+row*1.87+extra*smooth(0,4.5,row),blend=smooth(join,86.31,thighLevel(h));
        let t=1;while(t<rows.length-1&&rows[t]<h)t++;
        const b=(h-rows[t-1])/(rows[t]-rows[t-1]),p=leg[+(x>0)];
        const m=rings.get(rows[t-1])[j]*3,l=rings.get(rows[t])[j]*3;
        X=mix(mix(p[m],p[l],b),X,blend);Y=mix(mix(p[m+1],p[l+1],b),Y,blend);Z=mix(mix(p[m+2],p[l+2],b),Z,blend);
        uv[2*i+1]=h;
      }
      pos[i*3]=X;pos[i*3+1]=Y;pos[i*3+2]=Z;
    }
    for(const [attr,array,size] of [['position',pos,3],['rest',rest,3],['dermis',dermis,4],['features',features,4],['uv',uv,2]])geo.setAttribute(attr,new T.BufferAttribute(array,size));
    geo.setIndex(new T.BufferAttribute(index,1));geo.userData.seam=[];
    geo.addGroup(0,legCount,0);geo.addGroup(legCount,legCount,1);geo.addGroup(2*legCount,index.length-2*legCount,0);
    AtelierShape.smoothNormals(geo);geo.computeBoundingBox();
    geo.userData.neck=neck;geo.userData.hips=hips;
    geo.userData.headFrame={head,neck,tilt,swing,turn:(s.turn??0)*PI/180-.47*swing};
    geo.userData.hipWidth=max(sides[0].width,sides[1].width);
    geo.userData.soft=new Float32Array(soft);
    return geo;
  }
  return {build,eye,globe,lids,lidSlide,socket,mouth,opening};
})();
