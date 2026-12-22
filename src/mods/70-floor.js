// The floor under the lights, drawn as one thin sheet over whatever floor the venue has: bright round the table and falling off
// towards the boards, a soft shadow under the table, and the lamps of the ceiling glancing off it. One quad, no extra render
// pass, so the cheapest phones get it too. Venues under the open sky are left alone.
const FLOOR={v:{        // venue: [dark at the edge, metres where it is darkest, gloss, lamp colour, brightness round the table]
  arena:[.42,8,.30,0xfff0e0,.80],champ:[.50,8,.34,0xd8e4ff,.88],shanghai:[.40,8,.30,0xfff0e0,.88],paris:[.40,8,.32,0xffeedd,.88],esports:[.25,8,.35,0x9fe8ff,1],
  hall:[.34,8,.24,0xfff4e6,.88],gym:[.34,8,.42,0xffe6bd,.92],shabby:[.38,7,.22,0xfff8e0,.86],sauna:[.30,7,.3,0xffe2b8,.92],subway:[.34,7,.34,0xeaf2ff,.92],palace:[.30,8,.3,0xffe8c8,.92]}};
FLOOR.u={edge:{value:.4},far:{value:8},gloss:{value:.3},lamp:{value:new T.Color()},mid:{value:.9}};
FLOOR.m=new T.Mesh(new T.PlaneGeometry(26,26),new T.ShaderMaterial({uniforms:FLOOR.u,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
  fragmentShader:`uniform float edge,far,gloss,mid; uniform vec3 lamp; varying vec3 w;
    float box(vec2 p,vec2 b,float s){ vec2 d=abs(p)-b; return 1.-smoothstep(-s,s,length(max(d,0.))+min(max(d.x,d.y),0.)); }
    void main(){ float r=length(w.xz*vec2(1.12,1.)), light=mix(mid,1.-edge,smoothstep(1.6,far,r));
      light*=1.-.42*box(w.xz,vec2(.72,1.32),.42);                                     // under the table
      if(gloss<=0.){ gl_FragColor=vec4(0.,0.,0.,1.-light); return; }                  // low quality: no lamps
      vec3 v=normalize(w-cameraPosition), q=w+vec3(v.x,-v.y,v.z)*(7./max(-v.y,.05));      // where the ceiling shows in the floor
      float row=box(vec2(abs(abs(q.x)-2.6),q.z),vec2(.35,5.5),1.1), f=pow(1.-clamp(-v.y,0.,1.),3.);
      gl_FragColor=vec4(lamp*row*gloss*(.12+f)*(1.-.7*box(w.xz,vec2(.72,1.32),.3)),1.-light); }`}));
FLOOR.m.rotation.x=-Math.PI/2; FLOOR.m.position.y=.004; FLOOR.m.renderOrder=-5; FLOOR.m.visible=false; FLOOR.m.raycast=()=>{}; scene.add(FLOOR.m);
{ const as=applySettings; applySettings=function(...x){ const r=as(...x); FLOOR.u.gloss.value=SET.quality==='low'?0:FLOOR.g||0; return r; };
  const av=applyVenue; applyVenue=function(n){ const r=av(n), f=FLOOR.v[VEN.cur], u=FLOOR.u; FLOOR.m.visible=!!f; if(f){ u.edge.value=f[0]; u.far.value=f[1]; FLOOR.g=f[2]; u.gloss.value=SET.quality==='low'?0:f[2]; u.lamp.value.setHex(f[3]); u.mid.value=f[4]; } return r; }; }
