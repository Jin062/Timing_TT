// The people in the stands: small modelled figures instead of flat cut-outs. Who reacts, when and for how long is still the
// original crowdReact/crowdPoses; only what is drawn is new. A stand costs at most six draw calls (three poses, near and far),
// and the clapping and jumping happen in the vertex shader. Seats further than FAN.near metres get the light figures.
const FAN={near:8.6,geo:null,time:{value:0},crowds:[],poses:['FanSit','FanUp','FanClap'],of:[0,1,1,2]};
const FAN_TONES=`vec3 SHIRT(float k){ int i=int(k*11.99); return i==0?vec3(.34,.05,.06):i==1?vec3(.05,.10,.28):i==2?vec3(.52,.53,.56):i==3?vec3(.035,.037,.045):i==4?vec3(.46,.36,.20):i==5?vec3(.07,.18,.15):i==6?vec3(.20,.12,.22):i==7?vec3(.12,.24,.36):i==8?vec3(.30,.17,.11):i==9?vec3(.20,.21,.24):i==10?vec3(.44,.42,.38):vec3(.07,.075,.10); }
    vec3 SKIN(float k){ int i=int(k*4.99); return i==0?vec3(.62,.41,.30):i==1?vec3(.54,.34,.24):i==2?vec3(.32,.18,.115):i==3?vec3(.68,.47,.36):vec3(.58,.38,.28); }
    vec3 HAIR(float k){ int i=int(k*4.99); return i==0?vec3(.018,.014,.013):i==1?vec3(.035,.022,.015):i==2?vec3(.10,.055,.028):i==3?vec3(.20,.195,.19):vec3(.022,.018,.017); }`;
function fanMat(pose,lite,gain){
  return new T.ShaderMaterial({uniforms:{time:FAN.time,gain:{value:gain},one:{value:new T.Vector3()}},defines:{POSE:pose,...(lite?{LITE:1}:{})},extensions:{derivatives:true},
  vertexShader:`attribute vec3 spot; uniform float time; uniform vec3 one; varying vec3 lit; varying vec3 cool; varying vec3 vSpot; varying vec4 who;
    #ifdef LITE
      varying vec3 tSkin; varying vec3 tShirt; varying vec3 tHair; varying vec3 tPants; varying float cuff;
      ${FAN_TONES}
    #endif
    void main(){
      #ifdef USE_INSTANCING
        vec3 s=instanceColor; mat4 M=modelMatrix*instanceMatrix;
      #else
        vec3 s=one; mat4 M=modelMatrix;
      #endif
      float seed=s.x, phase=s.y*6.283; vec3 p=position; p.x*=.94+.16*fract(seed*17.);
      #if POSE==0
        p.x+=sin(time*1.3+phase)*.012*p.y; p.z+=(sin(time*.9+phase*2.)*.01+(seed-.5)*.12)*max(0.,p.y-.55);
        p.x+=(sin(time*(.35+.3*seed)+phase*3.)*.35+sin(phase)*.2)*smoothstep(1.5,1.6,spot.y)*p.z*.25;
      #elif POSE==1
        p.y+=abs(sin(time*(5.5+2.*seed)+phase))*.13; p.x+=sin(time*6.+phase)*.05*max(0.,p.y-1.1);
      #else
        if(p.y>.95&&p.z>.16) p.x*=1.+.45*sin(time*(13.+3.*seed)+phase); p.y+=abs(sin(time*5.+phase))*.03;
      #endif
      who=vec4(fract(seed*7.31),fract(seed*37.),fract(seed*91.),fract(seed*53.)); vSpot=spot;
      vec3 n=normalize((M*vec4(normal,0.)).xyz), w=(M*vec4(p,1.)).xyz, to=normalize(vec3(0.,3.,0.)-w);
      float key=clamp(dot(n,to)*.6+.4,0.,1.), top=clamp(n.y,0.,1.), near=1.-smoothstep(6.,15.,length(w.xz));
      float rim=pow(clamp(1.-abs(dot(n,normalize(cameraPosition-w))),0.,1.),2.5);
      float deep=POSE==0?mix(.55,1.,smoothstep(.35,.95,p.y)):mix(.45,1.,smoothstep(.3,1.2,p.y));      // the row in front keeps the light off their legs
      lit=(vec3(1.,.92,.84)*key*(.42+.95*near)+vec3(.3,.42,.85)*(.24+.55*top))*1.05*deep; cool=vec3(.05,.08,.2)*rim*(.3+.6*top)*deep;
      #ifdef LITE
        tSkin=SKIN(who.y); tShirt=SHIRT(who.x); tHair=HAIR(who.z)+.012; tPants=mix(vec3(.02,.024,.04),vec3(.10,.095,.09),fract(who.w*9.)); cuff=who.z>.55?.5:.33;
      #endif
      gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
  fragmentShader:`uniform float gain; varying vec3 lit; varying vec3 cool; varying vec3 vSpot; varying vec4 who;
    #ifdef LITE
      varying vec3 tSkin; varying vec3 tShirt; varying vec3 tHair; varying vec3 tPants; varying float cuff;
    #else
      ${FAN_TONES}
    #endif
    void main(){ float x=abs(vSpot.x), y=vSpot.y, z=vSpot.z;                 // sideways, height, depth on the upright body (the face is at about -0.12)
      #ifdef LITE
        vec3 c=y>.99||x>.36?(x>cuff?tSkin:tShirt):tPants;
        if(y>1.56&&x<.16) c=y>(z<-.05?1.795:1.665)?tHair:z<-.06&&abs(y-1.727)<.006&&abs(x-.031)<.012?tHair:tSkin;
      #else
        vec3 skin=SKIN(who.y), hair=HAIR(who.z), c=SHIRT(who.x), pants=mix(vec3(.02,.024,.04),vec3(.10,.095,.09),fract(who.w*9.));
        vec3 shirt=c, other=SHIRT(fract(who.x*5.+who.w)); float px=max(fwidth(y),.002), style=who.w;
        if(style<.25) c=mix(other,shirt,smoothstep(.035,.035+px,x+step(0.,z)));                                  // an open jacket, stripes, a chest band
        else if(style<.4) c=mix(shirt,other,smoothstep(.3,.6,abs(fract(y*14.)-.5)*2.)*clamp(1.-px*30.,0.,1.)+.5*clamp(px*30.,0.,1.));
        else if(style<.55) c=mix(shirt,other,smoothstep(1.3,1.3+px,y)*(1.-smoothstep(1.38,1.38+px,y)));
        float cuff=style<.25||who.z>.55?.5:.33; c=mix(c,skin,smoothstep(cuff,cuff+px,x));
        if(x<.36) c=mix(pants,c,smoothstep(.99,.99+px,y)); if(y<.09) c=vec3(.25);
        float neck=1.545+.03*smoothstep(-.06,.06,z)+(style<.25?.02:0.); c=mix(c,skin*(.8+.2*smoothstep(1.6,1.66,y)),smoothstep(neck,neck+px,y)*step(x,.16));
        if(y>1.6&&z<-.04){ float soft=max(px,.004), ex=length(vec2((x-.031)*.55,y-1.727));
          c=mix(c,vec3(.03,.022,.02),.8*(1.-smoothstep(.0045,.0045+soft*.8,ex)));
          c=mix(c,hair,.55*clamp(1.6-px*90.,0.,1.)*(1.-smoothstep(.0025,.0025+soft,abs(y-1.752+x*.1)))*smoothstep(.012,.018,x)*(1.-smoothstep(.044,.052,x)));
          c=mix(c,skin*vec3(.8,.52,.5),.8*(1.-smoothstep(.005,.005+soft,abs(y-1.655)))*(1.-smoothstep(.018,.026,x))); }
        bool lng=who.y>.55; float front=mix(1.788,1.772,fract(who.z*7.))+.02-x*x*7.+.006*sin(vSpot.x*160.+who.z*40.), line=mix(front,lng?1.56:1.665,smoothstep(-.085,lng?-.015:.015,z));
        float h=smoothstep(line,line+max(px,.006),y)*step(x,.16); if(lng) h=max(h,step(1.47,y)*smoothstep(0.,.02,z)*step(x,.12));
        c=mix(c,who.z>.86?other*.9:hair*(.8+.5*sin(vSpot.x*210.+z*120.)*clamp(1.-px*60.,0.,1.))+.012,h);
      #endif
      gl_FragColor=vec4(pow((c*lit+cool*.35)*gain,vec3(.4545)),1.); }`}); }
function fanFill(C){ // put every spectator into the mesh of the pose they are in; the rest of each mesh is not drawn
  const F=C.fan, lite=SET.quality==='low', at=new Array(F.ims.length).fill(0);
  C.mats.forEach((m,i)=>{ const k=FAN.of[C.pose[i]]+(lite||F.far[i]?3:0), im=F.ims[k], n=at[k]++; im.setMatrixAt(n,m); im.setColorAt(n,F.who[i]); });
  F.ims.forEach((im,k)=>{ im.count=at[k]; im.visible=at[k]>0; im.instanceMatrix.needsUpdate=true; if(im.instanceColor) im.instanceColor.needsUpdate=true; }); F.last=C.pose.slice(); F.lite=lite; }
FAN.old=silCrowd;
silCrowd=function(g,seats,R,opt){ const n=seats.length, gain=(opt.dim||1)*(opt.silDim||.86)*.8, empty=new T.BufferGeometry();
  const C={parts:{},mats:seats.map(st=>M4(st.p.x,st.p.y-.43,st.p.z,st.ry+(R()-.5)*.3)),seats:seats.map(s=>s.p),phase:seats.map(()=>R()*6.28),amp:seats.map(()=>.5+R()),pose:new Uint8Array(n),plan:new Array(n).fill(null),lastCheer:0,idle:0,react:seats.map(()=>R())};
  C.fan={who:seats.map(()=>new T.Color(R(),R(),R())),far:seats.map(s=>Math.hypot(s.p.x,s.p.z)>FAN.near),ims:[]};
  for(let k=0;k<6;k++){ const im=new T.InstancedMesh(FAN.geo?FAN.geo[k]:empty,fanMat(k%3,k>2,gain),Math.max(1,n)); im.instanceColor=new T.InstancedBufferAttribute(new Float32Array(Math.max(1,n)*3),3); im.frustumCulled=false; im.visible=false; im.userData.fan=k; C.fan.ims.push(im); g.add(im); }
  FAN.crowds.push(C); if(FAN.geo) fanFill(C); return C; };
{ const an=animCrowd; animCrowd=function(a){ const C=VEN.crowds[VEN.cur]; if(!C||!C.fan) return an(a); if(FAN.geo&&(C.fan.lite!==(SET.quality==='low')||C.pose.some((v,i)=>v!==C.fan.last[i]))) fanFill(C); };
  const ct=crowdTick; crowdTick=function(){ if(SET.quality!=='low') FAN.time.value=performance.now()/1000%3600; else { const C=VEN.crowds[VEN.cur]; if(C&&C.fan&&FAN.geo&&!C.fan.lite) fanFill(C); } return ct(); }; }
// single people standing or sitting around the hall
vPerson=function(g,x,z,ry,o={}){ const P=new T.Group(), k=o.sit?0:o.cheer?1:2, m=fanMat(k,SET.quality==='low',.9), o1=new T.Mesh(FAN.geo?FAN.geo[k]:new T.BufferGeometry(),m), s=Math.abs(Math.sin(x*12.9+z*78.2+ry*3.1)*4375.5)%1;
  m.uniforms.one.value.set(s,s*7.7%1,s*3.3%1); if(k===2) m.uniforms.time={value:0}; o1.position.y=o.sit?-.45:0; o1.userData.fan=k+(SET.quality==='low'?3:0); o1.frustumCulled=false; P.add(o1); (FAN.solo||(FAN.solo=[])).push(o1);
  if(FAN.geo) o1.geometry=FAN.geo[o1.userData.fan]; P.position.set(x,o.y||0,z); P.rotation.y=ry; g.add(P); return P; };
FAN.ready=fetch('models/fans.bin').then(r=>{ if(!r.ok) throw new Error('fans '+r.status); return r.arrayBuffer(); }).then(b=>{
  const hl=new DataView(b).getUint32(4,true), h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,8,hl))), o0=8+hl;
  const geo=n=>{ const p=h.parts[n], g=new T.BufferGeometry(), f=(o,s)=>Float32Array.from(new Int16Array(b,o0+o,p.n*3),v=>v/32767*s);
    g.setAttribute('position',new T.BufferAttribute(f(p.p,h.scale),3)); g.setAttribute('normal',new T.BufferAttribute(f(p.nm,1),3)); g.setAttribute('spot',new T.BufferAttribute(f(p.b,h.scale),3)); g.setIndex(new T.BufferAttribute(new Uint16Array(b,o0+p.x,p.i),1)); return g; };
  FAN.geo=[...FAN.poses.map(geo),...FAN.poses.map(n=>geo(n+'Lo'))];
  for(const C of FAN.crowds){ C.fan.ims.forEach((im,k)=>{ im.geometry=FAN.geo[k]; }); fanFill(C); }
  for(const o of FAN.solo||[]) o.geometry=FAN.geo[o.userData.fan]; }).catch(e=>console.warn('[skin] fans',e.message));
