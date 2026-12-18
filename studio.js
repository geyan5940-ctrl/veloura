'use strict';
const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)];
const T=THREE, V=T.Vector3, {min,max,cos,sin,abs}=Math, clamp=(x,a,b)=>min(b,max(a,x));
const icon=id=>`<svg aria-hidden="true" class="ico"><use href="#${id}"/></svg>`;
const styles=[
  ['轻透黑丝','薄雾黑丝','#211b25',32,58,46],['柔光白丝','月光白丝','#fff9f0',23,43,60],['自然肤色','蜜桃裸纱','#d19469',52,39,39],
  ['菱格网袜','菱格网袜','#211b25',9,22,42],['花边蕾丝','蔷薇蕾丝','#211b25',40,54,50],['不穿袜','粉色运动套装','#211b25',100,0,50]
];
const poses=['轻盈踮脚','自然站立','交叠站姿','侧身点地'];
const initial={style:5,pose:1,head:50,shoulders:50,chest:50,bust:50,torso:50,waist:50,arms:50,reach:50,spreadArms:50,turn:0,
  blink:0,jaw:0,round:0,nod:0,sway:68,tuck:false,hairColor:'#1c191e',
  inner:0,outer:0,braColor:'#523047',briefColor:'#523047',laceColor:'#e7b3bc',shirtColor:'#e5a2b0',shortColor:'#d491a1',
  linkedHips:true,hipWidth:50,hipWidthR:50,seat:50,seatR:50,softness:50,eyeX:50,eyeY:50,eyeZ:50,eyeSize:50,
  color:styles[0][2],skin:'#ffcfbc',nail:'#eb9299',hem:81,transparency:32,gloss:58,strength:46,seam:false,full:50,thigh:50,calf:50,ankle:50,length:50,stance:50,size:50,width:50,depth:50,arch:50,toes:50,spread:50,tip:0,cuts:[[],[]]};
let state=structuredClone(initial),tab='body',tool='orbit',view=0,historyPast=[],historyNext=[];
const canvas=$('#view'),stage=$('#stage');
let renderer;
try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true})}catch(err){$('#error').hidden=false;throw err}
const scene=new T.Scene(),camera=new T.OrthographicCamera(-65,65,55,-55,.1,700);
const focus=new V(),temp=new V(),ray=new T.Raycaster();
let yaw=.32,pitch=.235,w=1,h=1,zoom=1,frameHeight=220,figure=null,autoFrame=true,legs=[],stockings=[],drag=null,recoil=null,aspect=1,modelDirty=true,renderId=0;
const shaders=[AtelierSilk.materials(),AtelierSilk.materials()];
const hairstyles=new Map();
let hair;
const rig=AtelierRig.controller({move:(...args)=>hair.move(...args)},request);
// Public, non-destructive animation inputs for future audio or motion drivers.
window.VelouraMotion={set:rig.drive,release:()=>rig.drive(null),blink:()=>rig.play('once')};
function fitHair(){
  if(!hairstyles.has(state.tuck))hairstyles.set(state.tuck,AtelierHair.create(state.tuck));
  if(hair)scene.remove(hair.mesh);
  hair=hairstyles.get(state.tuck);scene.add(hair.mesh);
  hair.fit(figure.geometry.userData.headFrame,state);
}
let motion,portrait,wardrobe,layer='outfit',portraitEyeSig='';
function refitLayers(){AtelierDetails.update(figure);wardrobe.update()}
function showLayers(){
  wardrobe.show(layer);
  hair.mesh.visible=portrait.root.visible=layer!=='split';
}
function selectLayer(next){
  const resize=layer==='split'||next==='split';layer=next;
  showLayers();
  if(layer==='split')selectTool('orbit');
  if(resize)preset(view);
  modePanel();
}
const shadows=[],shadowMat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{amount:{value:1}},vertexShader:`varying vec2 vP;void main(){vP=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 vP;uniform float amount;void main(){gl_FragColor=vec4(.30,.182,.257,amount*exp(-5.8*dot(vP,vP)));}`});
const plane=new T.PlaneGeometry(1,1);plane.rotateX(-Math.PI*.5);
function shadow(x,z,sx,sz,turn,strength){
  const mesh=new T.Mesh(plane,shadowMat.clone());mesh.position.set(x,-.08,z);mesh.rotation.y=turn;mesh.scale.set(sx*4,1,sz*4);mesh.material.uniforms.amount.value=strength;
  scene.add(mesh);shadows.push(mesh);
}
function setupModel(){
  for(const {group} of legs){scene.remove(group);group.children.forEach(m=>m.geometry.dispose())}
  for(const m of shadows){scene.remove(m);m.material.dispose()}shadows.length=0;
  if(figure){scene.remove(figure);figure.traverse(m=>m.geometry.dispose())}
  stockings=[];
  const pair=[-1,1].map(side=>AtelierShape.build(side,state));
  AtelierShape.fitPair(pair);
  figure=new T.Mesh(AtelierFigure.build(pair,{...state,turn:0}),shaders.map(m=>m.body));
  motion=AtelierMotion.bind(figure.geometry,state);
  AtelierDetails.attach(figure);
  wardrobe=AtelierWardrobe.attach(figure,state);

  const eyeSig=[state.eyeX,state.eyeY,state.eyeZ,state.eyeSize].join(',');
  if(portrait&&portraitEyeSig!==eyeSig){scene.remove(portrait.root);portrait.root.traverse(o=>{if(o.geometry)o.geometry.dispose()});portrait=null}
  portraitEyeSig=eyeSig;
  if(!portrait){
    portrait=AtelierPortrait.create(figure.geometry,shaders[0].uniforms.skin);
    scene.add(portrait.root);
  }
  rig.bind(figure.geometry,portrait,shaders[0].uniforms);
  fitHair();
  showLayers();
  figure.name='Veloura · 运动套装';scene.add(figure);
  if(autoFrame)frameView();
  legs=pair.map((l,i)=>{
    const mat=shaders[i],group=new T.Group();
    const add=(g,m)=>{let obj=new T.Mesh(g,m);group.add(obj);return obj};
    l.body.dispose();
    AtelierCloth.bind(l.fabric);
    AtelierCloth.restoreCuts(l.fabric,state.cuts[i]);
    const sock=add(l.fabric,mat.fabric);sock.renderOrder=1;sock.userData.index=i;stockings.push(sock);
    scene.add(group);
    for(const [x,y,z,sx,sz,turn] of l.contact){
      const gap=max(y,0),fade=Math.exp(-gap*.47);
      shadow(x,z,sx+.29*gap,sz+.22*gap,turn,.24*fade);
      shadow(x+1.5,z+1,sx*1.98,sz*2.3,turn,.074*Math.exp(-gap*.14));
    }
    return {group,ankle:l.ankle,knee:l.knee,side:l.side};
  });
  shadow(3,2,30,17,.15,.105);shadow(16,-7,36,9,.41,.072);
}
function render(now){
  renderId=0;
  if(modelDirty){clearDeform();setupModel();modelDirty=false}
  if(motion.active){
    motion.step(now);refitLayers();
    if(motion.active)request();
  }
  if(hairstyles.get(state.tuck)!==hair){fitHair();showLayers()}
  wardrobe.dress(state);wardrobe.show(layer);
  hair.color(state.hairColor);
  rig.tick(now,state);
  let opening=1;
  if(recoil){
    const age=performance.now()-recoil.time;
    const t=clamp(age/(recoil.tear?245:335),0,1);
    // A monotone release cannot overshoot through the underlying surface.
    recoil.uniforms.extent.value=recoil.from*(1-t)**3*(1+3*t);
    opening=recoil.tear?clamp(age/430,0,1):t;
    if(opening===1)recoil=null;else request();
  }
  shaders.forEach((m,i)=>{m.set(state,state.cuts[i],legs[1-i],recoil?.tear,opening);stockings[i].visible=state.style!==5&&layer!=='split'});
  for(const sock of stockings) drape(sock.geometry,shaders[sock.userData.index].uniforms);
  shadows.forEach(x=>x.visible=pitch>.012&&layer!=='split');
  renderer.render(scene,camera);
}
function request(rebuild=false){modelDirty=modelDirty||rebuild;if(!renderId)renderId=requestAnimationFrame(render)}
function orient(schedule=true){
  camera.position.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)).multiplyScalar(240).add(focus);
  camera.lookAt(focus);camera.updateMatrixWorld();
  camera.top=frameHeight/zoom/2;camera.bottom=-camera.top;camera.right=camera.top*aspect;camera.left=-camera.right;
  camera.updateProjectionMatrix();$('#zoomVal').textContent=Math.round(zoom*100)+'%';if(schedule)request();
}
function size(){
  w=stage.clientWidth;h=stage.clientHeight;aspect=w/h;renderer.setPixelRatio(min(2,max(1.35,devicePixelRatio)));
  renderer.setSize(w,h,false);
  if(figure&&autoFrame)frameView();else orient();
  request();
}
function frameView(){
  const {geometry:g}=figure,{hips,neck}=g.userData,top=g.boundingBox.max.y+1.75*g.userData.headFrame.head;
  const span=g.boundingBox.max.x-g.boundingBox.min.x;
  // Leave just enough room for the bottom toolbar, including on short stages.
  const footRoom=clamp((h<540?68:102)/h,.117,.28);
  frameHeight=max((top+2)/(1-.051-footRoom),(span+11)/aspect);
  const frame=(y,z,height,width)=>{
    focus.set(0,y,z);zoom=min(16,frameHeight/max(height,width/aspect));
  };
  if(layer==='split'){
    frame(hips+24,0,104,165*max(1,g.userData.hipWidth));orient(false);return;
  }
  if(view===0){focus.set(0,top*.5-(footRoom-.051)*frameHeight*.5,1);zoom=1}
  if(view===1)frame(hips*.458,1,hips*1.23,span*.92);
  if(view===2)frame(8,5.4,38.33,51.4);
  if(view===3)frame((hips+top)*.5-2,0,top-hips+16,span+12);
  if(view===4){focus.set(0,(neck+top)*.5-1.48,1);zoom=frameHeight/max(top-neck+10.5,34/aspect)}
  if(view===5)frame(hips+2.7,0,52,12+40*g.userData.hipWidth);
  orient(false);
}
function preset(n){
  view=n;autoFrame=true;
  if(motion?.active){motion.reset();refitLayers()}
  yaw=[.24,.19,.36,.27,.08,.12][n];pitch=[.063,.073,.49,.07,.037,.025][n];
  if(layer==='split'){yaw=.11;pitch=.058}
  if(figure)frameView();
  orient();$$('[data-view]').forEach(b=>b.classList.toggle('selected',+b.dataset.view===n));
}
function pan(x,y){
  autoFrame=false;
  const k=frameHeight/zoom/h;
  focus.addScaledVector(temp.setFromMatrixColumn(camera.matrixWorld,0),-x*k);
  focus.addScaledVector(temp.setFromMatrixColumn(camera.matrixWorld,1),y*k);orient();
}
function magnify(r,x=w/2,y=h/2){
  const old=zoom;zoom=clamp(zoom*r,.62,16);
  pan((x-w/2)*(1-zoom/old),(y-h/2)*(1-zoom/old));
}
function zoomAt(event){event.preventDefault();const rect=canvas.getBoundingClientRect();magnify(Math.exp(-clamp(event.deltaY,-160,160)*.00153),event.clientX-rect.left,event.clientY-rect.top)}
new ResizeObserver(size).observe(stage);
function hitAt(x,y){
  let rect=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2(2*(x-rect.left)/w-1,1-2*(y-rect.top)/h),camera);
  for(const hit of ray.intersectObjects(stockings)){
    const u=hit.uv.x, top=state.hem-hit.uv.y+.72*cos((u-.5)*6.283)+.32*sin((u-.5)*6.283);
    if(top<0)return null;
    const geo=hit.object.geometry,idx=hit.object.userData.index;
    return {idx,normal:hit.normal.normalize(),world:hit.point,...AtelierCloth.knitFrame(geo,hit.face,hit.uv1)};
  }
}
const drape=AtelierCloth.update;
function clearDeform(){
  recoil=null;
  shaders.forEach(({uniforms:u},i)=>{u.extent.value=0;if(stockings[i])drape(stockings[i].geometry,u)});
}
function relax(u,tear){recoil={from:u.extent.value,time:performance.now(),uniforms:u,tear};request()}
function pointerDown(e){
  if(e.button>2||drag)return;
  canvas.setPointerCapture(e.pointerId);clearDeform();request();
  let mode=e.button!==0||e.shiftKey?'pan':tool;
  const hit=mode==='pull'&&state.style!==5&&hitAt(e.clientX,e.clientY);
  if(mode==='pull'&&!hit)mode='orbit';
  drag={mode,id:e.pointerId,x:e.clientX,y:e.clientY,hit};
  if(hit){
    const u=shaders[hit.idx].uniforms;u.grip.value.copy(hit.world);u.gripNormal.value.copy(hit.normal);drag.u=u;
    drag.limit=(.055+.135*state.strength/100)*clamp(h,450,900)*min(1.65,Math.sqrt(zoom));
  }
  canvas.style.cursor=mode==='pan'?'move':'grabbing';
}
function rip(d,direction,dist){
  const {idx,chart,course,wale}=d.hit,cuts=state.cuts[idx];
  if(!d.cut){
    remember();
    const old=cuts.find(item=>{
      const [u,v,c,k]=item.chart,du=chart[0]-u;
      const y=(chart[1]-v)*k/item.size,x=(du-Math.round(du))*c/item.width;
      return Math.hypot(x-y*item.tilt,y)<1.17;
    });
    if(old){d.cut=old;d.startSize=old.size+.53;d.startWidth=old.width+.23}
    else{
      // Broken loops unzip along the wales even when pulled sideways.
      const x=direction.dot(course),y=direction.dot(wale),len=max(.001,Math.hypot(x,y));
      const scale=chart[1]>9?1:.65;
      d.startSize=scale*(2.15+.52*abs(y)/len);
      d.startWidth=scale*(.91+.42*abs(x)/len);
      d.cut={chart,tilt:.38*x*y/(len*len),size:d.startSize,width:d.startWidth};
      if(cuts.length===28)cuts.shift();cuts.push(d.cut);
    }
    relax(d.u,old?null:d.cut);buttons();
  }
  // Relaxing the grip cannot knit an opened stitch back together.
  const growth=max(0,(dist-d.limit)/h*14/zoom);
  const cut=d.cut;
  cut.size=max(cut.size,min(cut.chart[1]>9?10:4,d.startSize+growth));
  cut.width=max(cut.width,min(cut.chart[2]*.16,cut.size*.78,d.startWidth+.43*growth));
  request();
}
function pointerMove(e){
  const d=drag;
  if(!d||d.id!==e.pointerId)return;
  const dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(d.mode==='pull'){
    const dist=Math.hypot(dx,dy);
    const direction=new V().setFromMatrixColumn(camera.matrixWorld,0).multiplyScalar(dx).addScaledVector(temp.setFromMatrixColumn(camera.matrixWorld,1),-dy).normalize();
    if(d.cut||dist>=d.limit){
      rip(d,direction,dist);
    }else{
      const extent=6.15*Math.tanh(dist*frameHeight/h/zoom/6.15);
      d.u.pull.value.copy(direction).addScaledVector(d.hit.normal,-direction.dot(d.hit.normal)).multiplyScalar(.73);
      d.u.pull.value.addScaledVector(d.hit.normal,.71+.28*max(0,direction.dot(d.hit.normal))).normalize();
      d.u.extent.value=extent;
      request();
    }
  }else{
    if(d.mode==='orbit'){
      const turn=-dx*.008,next=clamp(pitch+dy*.006,-1.37,1.38);
      motion?.turn(turn,next-pitch,yaw+turn*.5);
      yaw+=turn;pitch=next;orient();
    }
    else pan(dx,dy);
    d.x=e.clientX;d.y=e.clientY;
  }
}
function endPointer(e){
  if(!drag||(e.pointerId!==undefined&&e.pointerId!==drag.id))return;
  if(drag.mode==='pull'&&!drag.cut)relax(drag.u);
  if(drag.cut)save();
  drag=null;canvas.style.cursor='';
}
canvas.addEventListener('pointerdown',pointerDown);canvas.addEventListener('pointermove',pointerMove);
for(let k of ['pointerup','lostpointercapture','pointercancel'])canvas.addEventListener(k,endPointer);
canvas.addEventListener('contextmenu',e=>e.preventDefault());canvas.addEventListener('wheel',zoomAt,{passive:false});
const palette={
  cloth:[['墨黑','#24202c'],['莓紫','#523047'],['胭脂','#ad455f'],['藕粉','#e7b3bc'],['象牙白','#fff4e7'],['雾蓝','#697e99']],
  hairColor:[['黑檀','#1c191e'],['栗棕','#57362b'],['可可','#34242a'],['红茶','#7d3936'],['浅金','#bf986a'],['银灰','#999099']],
  color:[['墨黑','#211b25'],['珍珠白','#fff9f0'],['裸肤','#d19469'],['烟灰','#686472'],['酒红','#7e2942'],['雾紫','#a597ba']],
  skin:[['瓷白','#ffe3d6'],['暖白','#ffcfbc'],['蜜桃','#f8b39d'],['小麦','#d18e68'],['蜜棕','#ad694e'],['深棕','#703e30']],
  nail:[['裸粉','#eb9299'],['亮红','#cf163f'],['勃艮第','#711933'],['乳白','#ffefea'],['紫罗兰','#9c7ac8'],['黑色','#15121c']]
};
const ranges={
  blink:['闭眼程度'],jaw:['嘴巴开合'],round:['圆唇程度'],nod:['抬头 / 低头',-14,14,'°'],sway:['发梢摆动'],
  head:['头部大小'],shoulders:['肩宽'],chest:['胸廓围度'],bust:['胸部大小'],torso:['躯干长度'],waist:['腰围'],arms:['手臂围度'],reach:['手臂长度'],spreadArms:['手臂张开度'],turn:['头部转向',-45,45,'°'],
  hipWidth:['胯部宽度'],hipWidthR:['右胯宽度'],seat:['臀部饱满度'],seatR:['右臀饱满度'],softness:['惯性幅度'],
  transparency:['透明度',0,92,'%'],gloss:['光泽度'],hem:['袜口高度',22,90,' cm'],strength:['撕裂阻力'],
  full:['整体丰盈度'],thigh:['大腿围度'],calf:['小腿围度'],ankle:['脚踝粗细'],length:['腿部长度'],stance:['双腿间距',15,95],
  size:['足长'],width:['足宽'],depth:['足部厚度'],arch:['足弓高度'],toes:['脚趾长度'],spread:['脚趾宽度'],tip:['踮脚幅度',0,65],eyeX:['眼睛水平',0,100],eyeY:['眼睛高度',0,100],eyeZ:['眼睛深浅',0,100],eyeSize:['眼睛大小',25,75]
};
const figurePresets={body:[['修长',[47,45,40,67,34,34,59,50,0,36,41,41,42,42]],['匀称',[50,50,50,50,50,50,50,50,0,50,50,50,50,50]],['健美',[48,73,65,50,53,72,52,60,0,52,56,56,66,66]]],figure:[['纤细',[23,33,38,35,66,50]],['匀称',[50,50,50,50,50,50]],['丰润',[80,70,64,60,50,65]]],feet:[['纤巧',[32,30,34,64,48,33,0]],['自然',[50,50,50,50,50,50,0]],['圆润',[50,72,83,41,41,66,0]]]};
const sets={body:['head','shoulders','chest','torso','waist','arms','reach','spreadArms','turn','bust','hipWidth','hipWidthR','seat','seatR'],figure:['full','thigh','calf','ankle','length','stance'],feet:['size','width','depth','arch','toes','spread','tip']};
const paired={hipWidth:'hipWidthR',seat:'seatR'};
function thumbnail(i){
  // High-contrast swatches remain legible at thumbnail sizes.
  const uid='tex'+i;
  let colors=[['#261f28','#5e5159','#82747b','#564851','#29232e'],['#b9adb4','#fdfbf6','#fff','#fff8f2','#aca0ab'],['#9b6145','#e6ae8a','#f7d1af','#e6ab86','#a06249'],['#9f675c','#f0bda3','#ffcfb7','#eead95','#a36556'],['#31242d','#795e62','#a1817a','#645057','#322731'],['#b87464','#f5c5ac','#ffdfc7','#f6bea6','#c47d6c']][i];
  const gradient=(id,colors)=>`<linearGradient id="${id}">${colors.map((c,i)=>`<stop offset="${[0,.21,.42,.66,1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const dark=['#17141e','#fff','#c5936d','#221921','#110e18'][i];
  return `<svg viewBox="0 0 110 88" preserveAspectRatio="xMidYMid slice"><defs>
    ${gradient(uid,colors)}${gradient('bg'+uid,['#c6816b','#edb197','#ffdac1','#ffc8b0','#c98370'])}
    <pattern id="mesh${i}" width="9" height="13" patternUnits="userSpaceOnUse"><path d="m0 0 9 13M9 0 0 13" stroke="#231620" stroke-width="1.1"/></pattern>
    <pattern id="rose${i}" width="22" height="16" patternUnits="userSpaceOnUse"><path d="M0 3Q8 14 12 5T22 3M0 13Q5 7 12 13T22 13" fill="none" stroke="${dark}" stroke-width="1.65"/><g fill="${dark}">${Array.from({length:6},(_,j)=>`<ellipse cx="6" cy="4.4" rx="1.67" ry="3.3" transform="rotate(${j*60} 6 8)"/>`).join('')}<path d="M13 8Q14 1 20 3Q16 4 13 8M12 9Q16 6 20 9Q16 12 12 9"/></g></pattern>
    <clipPath id="cut${i}"><path d="M-30 -30C-29 20-32 43-23 111H21C29 66 29 7 31-30Z"/></clipPath>
    </defs><g transform="translate(54,43) rotate(22) translate(0,-42)" clip-path="url(#cut${i})">
    <rect x="-30" y="-30" width="61" height="151" fill="url(#bg${uid})"/>
    ${i===5?'':`<path d="M-31 11 Q-2 18 31 10 V113H-31Z" fill="url(#${uid})"/>
    ${i===3?`<rect x="-32" y="17" width="68" height="100" fill="url(#mesh${i})"/>`:''}
    <path d="M-31 11 Q-1 18 31 10 V24 Q0 31-31 25Z" fill="${dark}" opacity="${i===4?.03:.85}"/>
    <path d="M-31 12Q0 19 31 11M-31 26Q0 33 31 25M-31 29Q0 36 31 28" stroke="${dark}" stroke-width="1.35" fill="none"/>
    ${i===4||i===1?`<path d="M-31 12Q0 19 31 11V36Q0 43-31 37Z" fill="url(#rose${i})"/>`:''}
    <path d="M-22 10 Q-17 38-14 96L-7 97Q-13 39-12 11" fill="#ffffff" opacity=".08"/>`}</g></svg>`;
}
const chips=styles.map((style,i)=>`<button data-style="${i}"><span class="swatch">${thumbnail(i)}<i>${icon('check')}</i></span>${style[0]}</button>`).join('');
function sliders(...keys){return keys.map(key=>{
  const [name,start=0,end=100,unit='%']=ranges[key];
  const label=!state.linkedHips&&paired[key]?'左'+name.replace('部',''):name;
  return `<label class="slider"><span>${label}</span><output>${state[key]}${unit}</output><input type="range" data-slider="${key}" min="${start}" max="${end}" value="${state[key]}" style="--value:${100*(state[key]-start)/(end-start)}%"></label>`
}).join('')}
function colors(key,title){
  let current=state[key];
  return `<section><h2>${title}<small>${current.toUpperCase()}</small></h2><div class="colors">${(palette[key]||palette.cloth).map(([name,color])=>`<button aria-label="${name}" title="${name}" class="${current===color?'on':''}" data-color="${color}" data-key="${key}" style="--c:${color}">${icon('check')}</button>`).join('')}<label class="wheel" title="自定义颜色">${icon('add')}<input type="color" aria-label="自定义${title}" data-picker="${key}" value="${current}"></label></div></section>`;
}
function layerOptions(){
  const modes=[['outfit','完整穿搭'],['inner','内衣裤'],['tape','创可贴'],['split','拆分查看']];
  return `<section><h2>服装层次</h2><div class="presets layers four">${modes.map(([k,title])=>`<button data-layer="${k}" class="${layer===k?'chosen':''}" aria-pressed="${layer===k}">${title}</button>`).join('')}</div></section>`;
}
function costumeOptions(group,title){
  return `<section><h2>${title}</h2><div class="presets layers">${AtelierWardrobe.collections[group].map((name,i)=>`<button data-garment="${group}" data-variant="${i}" class="${state[group]===i?'chosen':''}" aria-pressed="${state[group]===i}">${name}</button>`).join('')}</div></section>`;
}
function modePanel(){
  const fabric=tab==='fabric';
  if(tab==='dress'){
    $('#panel').innerHTML=`<div class="body-panel wardrobe">${layerOptions()}
      ${costumeOptions('inner','内衣套装')}${costumeOptions('outer','外搭套装')}
      ${colors('braColor','内衣颜色')}${colors('briefColor','内裤颜色')}${colors('laceColor','蕾丝与镶边')}
      ${colors('shirtColor','上衣颜色')}${colors('shortColor','外裤颜色')}</div>`;
  }else if(tab==='animate'){
    const controls=[['blink','自动眨眼'],['talk','说话口型'],['turn','转头演示']];
    $('#panel').innerHTML=`<div class="body-panel"><section><h2>动作预览<button data-clear="animate" title="停止动作并恢复表情">${icon('reset')}</button></h2>
      <div class="presets layers">${controls.map(([key,label])=>`<button data-track="${key}" aria-pressed="${rig.tracks[key]}" class="${rig.tracks[key]?'chosen':''}">${label}</button>`).join('')}</div>
      <p>动作可叠加，再点一次停止。拖动滑块可单独摆姿。</p></section>
      <section><h2>表情与口型<button data-track="once" class="text-action">眨一下</button></h2>${sliders('blink','jaw','round')}</section>
      <section><h2>头颈</h2>${sliders('turn','nod')}</section>
      <section><h2>发型与惯性</h2><div class="presets">${['偏分披肩','双侧耳后'].map((name,i)=>`<button data-tuck="${i}" class="${+state.tuck===i?'chosen':''}">${name}</button>`).join('')}</div>${sliders('sway')}<p>转头时发根跟随，发尾延迟回摆。调到 0 关闭惯性。</p></section>${colors('hairColor','发色')}</div>`;
  }else if(fabric){
    $('#panel').innerHTML=`<section><h2>丝袜款式</h2><div class="gallery">${chips}</div></section>`+(state.style===5?colors('skin','肤色')+colors('nail','趾甲颜色'):
    colors('color','丝袜颜色')+`<section><h2>材质调节<button data-clear="material" title="恢复材质预设">${icon('reset')}</button></h2>${sliders('transparency','gloss','hem')}<label class="seam">后缝线<input type="checkbox" id="seam" ${state.seam?'checked':''}></label></section>
    <section><h2>拉扯设置</h2>${sliders('strength')}</section>`);
    $(`[data-style="${state.style}"]`).classList.add('chosen');
  }else if(tab==='body'){
    $('#panel').innerHTML=`<div class="body-panel">${layerOptions()}<section><h2>形体预设<button data-clear="body" title="恢复形体比例">${icon('reset')}</button></h2><div class="presets">${figurePresets.body.map(([name],i)=>`<button data-preset="${i}">${name}</button>`).join('')}</div></section>
      <section><h2>躯干</h2>${sliders('chest','bust','waist','torso')}</section>
      <section><h2>胯臀<label class="seam">左右联动<input id="linkedHips" type="checkbox" ${state.linkedHips?'checked':''}></label></h2>
        ${state.linkedHips?sliders('hipWidth','seat'):sliders('hipWidth','hipWidthR','seat','seatR')}</section>
      <section><h2>软组织动态</h2>${sliders('softness')}<p>拖动旋转时生效，调至 0 可关闭。</p></section>
      <section><h2>肩臂</h2>${sliders('shoulders','arms','reach','spreadArms')}</section>
      <section><h2>五官</h2>${sliders('eyeX','eyeY','eyeZ','eyeSize')}<p>拖动滑块调整眼睛的位置和大小。</p></section><section><h2>头颈</h2>${sliders('head','turn')}</section>${colors('skin','肤色')}</div>`;
    highlightPreset();
  }else{
    const isLeg=tab==='figure';
    $('#panel').innerHTML=`<section><h2>${isLeg?'腿型':'足型'}预设</h2><div class="presets">${figurePresets[tab].map(([name],i)=>`<button data-preset="${i}">${name}</button>`).join('')}</div></section>
      <section><h2>${isLeg?'腿部':'足部'}调节<button data-clear="${tab}" title="恢复默认比例">${icon('reset')}</button></h2>${sliders(...sets[tab])}</section>`+(isLeg?colors('skin','肤色'):colors('nail','趾甲颜色'));
    highlightPreset();
  }
  $$('[data-tab]').forEach(el=>{let yes=tab===el.dataset.tab;el.classList.toggle('active',yes);el.setAttribute('aria-selected',yes)});
  caption();buttons();request();
}
function highlightPreset(){
  $$('[data-preset]').forEach(b=>b.classList.toggle('chosen',figurePresets[tab][b.dataset.preset][1].every((v,i)=>v===state[sets[tab][i]])));
}
function caption(){
  const {style,color,hem}=state;
  const shade=palette.color.find(x=>x[1]===color)?.[0]||'定制';
  if(layer==='split'){
    $('#look').textContent='LAYERS';$('#name').textContent='服装拆分';$('#sub').textContent='外衣　 /　内衣裤　 /　创可贴';return;
  }
  $('#look').textContent=style===5?'FORM 01':'LOOK 0'+(style+1);
  const {inner,outer}=AtelierWardrobe.collections;
  $('#name').textContent=layer==='tape'?'创可贴造型':layer==='inner'?inner[state.inner]:style===5?outer[state.outer]:styles[style][2]===color?styles[style][1]:shade+['薄纱','柔光','轻纱','网袜','蕾丝'][style];
  $('#sub').textContent=style===5?'全身模型  /  '+poses[state.pose]:`${hem>59?'过膝长袜':hem>43?'及膝袜':'中筒袜'}   /   ${shade}`;
  $('#poseBtn span').textContent=poses[state.pose];
  $$('[data-pose]').forEach(b=>b.classList.toggle('selected',+b.dataset.pose===state.pose));
}
function buttons(){
  $('#undoBtn').disabled=historyPast.length===0;$('#redoBtn').disabled=historyNext.length===0;
  $('#mendBtn').disabled=!state.cuts.some(l=>l.length)||state.style===5;
  $('#tools').classList.toggle('sculpt',state.style===5);
  $('button[data-tool=pull]').disabled=state.style===5;
  if(state.style===5&&tool==='pull')selectTool('orbit');
}
function selectTool(t){
  if(t==='pull'&&state.style===5)return;
  tool=t;canvas.dataset.tool=t;$$('button[data-tool]').forEach(b=>{
    b.classList.toggle('selected',b.dataset.tool===t);
    b.setAttribute('aria-pressed',b.dataset.tool===t);
  });
}
function remember(){historyPast.push(structuredClone(state));if(historyPast.length>50)historyPast.shift();historyNext=[];buttons()}
function save(){try{localStorage.setItem('veloura-figure',JSON.stringify(state))}catch{}buttons()}
function change(fn,geometry=false){remember();fn();modePanel();save();request(geometry)}
function revert(undo){
  const from=undo?historyPast:historyNext,to=undo?historyNext:historyPast;
  if(!from.length)return;
  to.push(structuredClone(state));state=from.pop();clearDeform();modePanel();save();request(true);
}
function resetMat(){const [,,color,transparency,gloss,strength]=styles[state.style];Object.assign(state,{color,transparency,gloss,strength,hem:initial.hem,seam:false})}
let bubble;
function notify(text){
  const toast=$('#toast');toast.textContent=text;toast.classList.add('show');clearTimeout(bubble);bubble=setTimeout(()=>toast.classList.remove('show'),1850);
}
function exportImage(){
  const image=document.createElement('canvas'),ctx=image.getContext('2d');
  const factor=min(3,3200/max(w,h));image.width=w*factor;image.height=h*factor;
  const grad=ctx.createRadialGradient(image.width*.45,image.height*.39,0,image.width*.44,image.height*.45,.8*max(image.width,image.height));
  grad.addColorStop(0,'#fffdfa');grad.addColorStop(.74,'#f0e6e6');grad.addColorStop(1,'#e9dbdf');ctx.fillStyle=grad;ctx.fillRect(0,0,image.width,image.height);
  renderer.setPixelRatio(factor);renderer.render(scene,camera);ctx.drawImage(canvas,0,0);size();
  image.toBlob(blob=>{if(!blob){notify('保存失败，请重试');return}
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Veloura-'+$('#name').textContent+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);notify('已生成高清图片');});
}
function expand(){let yes=document.body.classList.toggle('expanded');$('#expandBtn').innerHTML=icon(yes?'shrink':'expand');$('#expandBtn').title=yes?'返回工作室 (Esc)':'沉浸预览 (F)'}
const poseMenu=$('#poseMenu');
function showPoses(on){poseMenu.hidden=!on;$('#poseBtn').setAttribute('aria-expanded',on)}
poseMenu.innerHTML=poses.map((name,i)=>`<button data-pose="${i}">${name}${icon('check')}</button>`).join('');
$$('button[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)));
// Do not replace a native colour input while its picker is open.
function revealDye(key){
  if(tab!=='dress'||layer==='split')return;
  if(key==='briefColor'||key==='braColor')layer='inner';
  if(key==='shirtColor'||key==='shortColor')layer='outfit';
  if(key==='laceColor'&&state.inner===0)layer='inner';
  showLayers();
  $('[data-layer]').forEach(b=>{const on=b.dataset.layer===layer;b.classList.toggle('chosen',on);b.setAttribute('aria-pressed',on)});
}
let adjusting=null;
$('#panel').addEventListener('input',e=>{
  const el=e.target,key=el.dataset.slider||el.dataset.picker;
  if(!key)return;
  if(adjusting!==el){adjusting=el;remember()}
  if(el.dataset.slider){
    state[key]=+el.value;el.previousElementSibling.textContent=el.value+(ranges[key][3]??'%');
    if(state.linkedHips&&paired[key])state[paired[key]]=state[key];
    el.style.setProperty('--value',100*(el.value-el.min)/(el.max-el.min)+'%');
    highlightPreset();
  }else{
    revealDye(key);state[key]=el.value;el.closest('section').querySelector('small').textContent=el.value.toUpperCase();
    el.closest('.colors').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.color===state[key]));
  }
  caption();request(!el.dataset.picker&&!['gloss','strength','transparency','softness','turn','nod','jaw','blink','round','sway'].includes(key));
});
$('#panel').addEventListener('change',e=>{
  if(e.target.id==='linkedHips'){
    change(()=>{
      state.linkedHips=e.target.checked;
      if(state.linkedHips)for(const [left,right] of Object.entries(paired))state[left]=state[right]=Math.round((state[left]+state[right])/2);
    },true);
    return;
  }
  if(e.target.id==='seam'){remember();state.seam=e.target.checked;request()}
  adjusting=null;save();
});
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!e.target.closest('#poseBox'))showPoses(false);
  if(!b||b.disabled)return;
  const {style,tab:newTab,view:n,pose,tool:t,color,key,preset:choice,clear}=b.dataset;
  if(b.dataset.garment){
    const k=b.dataset.garment;
    if(layer!=='split')selectLayer(k==='inner'?'inner':'outfit');
    change(()=>state[k]=+b.dataset.variant);return;
  }
  if(b.dataset.track){
    const k=b.dataset.track;rig.play(k,!rig.tracks[k]);
    if(k!=='once'){b.classList.toggle('chosen',rig.tracks[k]);b.setAttribute('aria-pressed',rig.tracks[k])}
    return;
  }
  if(b.dataset.tuck!==undefined){change(()=>state.tuck=!!+b.dataset.tuck);return}
  if(b.dataset.layer){selectLayer(b.dataset.layer);return}
  if((n!==undefined||style!==undefined||t==='pull'||b.id==='resetBtn'||b.id==='zoomVal')&&layer==='split')selectLayer('outfit');
  if(b.id==='resetBtn'&&layer!=='outfit')selectLayer('outfit');
  if(newTab==='dress'&&view!==0&&view!==3&&view!==5)preset(3);
  if(newTab==='animate'){
    if(layer==='split')selectLayer('outfit');
    preset(4);
  }
  if(newTab){tab=newTab;modePanel();$('#panel').scrollTop=0;return}
  if(style!==undefined){
    if(+style===state.style)return;
    change(()=>{state.style=+style;resetMat();state.cuts=[[],[]];selectTool(state.style===5?'orbit':'pull')},true);
  }
  if(n!==undefined)preset(+n);
  if(t)selectTool(t);
  if(color){revealDye(key);change(()=>{state[key]=color})}
  if(choice!==undefined)change(()=>sets[tab].forEach((key,i)=>state[key]=figurePresets[tab][+choice][1][i]),true);
  if(clear==='animate'){
    rig.stop();change(()=>{for(const k of ['blink','jaw','round','turn','nod','sway'])state[k]=initial[k]});return;
  }
  if(clear)change(()=>{
    if(clear==='material')resetMat();else sets[tab].forEach(k=>state[k]=initial[k]);
    if(clear==='body'){state.linkedHips=true;state.softness=initial.softness}
  },true);
  if(pose!==undefined){showPoses(false);if(+pose!==state.pose)change(()=>state.pose=+pose,true)}
  switch(b.id){
    case 'poseBtn':showPoses(poseMenu.hidden);break;
    case 'undoBtn':revert(true);break;
    case 'redoBtn':revert(false);break;
    case 'resetBtn':rig.stop();change(()=>state=structuredClone(initial),true);preset(0);selectTool('orbit');notify('已恢复初始设置');break;
    case 'expandBtn':expand();break;
    case 'zoomIn':magnify(1.2);break;
    case 'zoomOut':magnify(1/1.2);break;
    case 'zoomVal':preset(0);break;
    case 'mendBtn':change(()=>state.cuts=[[],[]]);notify('丝袜已修复');break;
    case 'exportBtn':exportImage();break;
  }
});
document.addEventListener('keydown',e=>{
  if(drag)return;
  const key=e.key.toLowerCase();
  if(e.ctrlKey||e.metaKey){if(key==='z'||key==='y'){e.preventDefault();revert(key==='z'&&!e.shiftKey)}return}
  if(e.altKey||e.target.type==='color')return;
  if(key==='escape'){if(document.body.classList.contains('expanded'))expand();showPoses(false)}
  if(key==='f')expand();if(['1','2','3','4','5','6'].includes(key))preset(+key-1);
  if(['t','r','m'].includes(key))selectTool({t:'pull',r:'orbit',m:'pan'}[key]);
});
try{let saved=JSON.parse(localStorage.getItem('veloura-figure'));
  if(!saved){const old=JSON.parse(localStorage.getItem('veloura-1'));if(old)saved={...old,style:5,cuts:[[],[]]}}
  if(saved&&styles[saved.style]&&saved.cuts?.length===2)state={...initial,...saved}}catch{}
size();preset(0);selectTool(state.style===5?'orbit':'pull');modePanel();


