// Broadcast colour grade. It runs inside every material's own shader (three.js "custom tone mapping"), so there is no
// extra render pass and it costs a few instructions per pixel even on the cheapest phones.
//  - colours that used to clip (salmon floors, cyan table tops) roll off smoothly and keep their hue
//  - very saturated areas are calmed down the way film does it, so large floors stop shouting over the ball
//  - a gentle S-curve, cooler shadows and warmer lights
//  - "house lights down": indoors the stands get darker with distance, so the table and the players stand out
// renderer.toneMappingExposure carries two numbers: whole part = how dark the stands get (0-9), fraction = exposure / 2.
const GRADE={on:true,v:{        // venue: [exposure, stands 0-9]
  arena:[.78,6],champ:[.80,5],shanghai:[.88,6],paris:[.92,4],esports:[.90,5],hall:[.92,3],gym:[.92,3],shabby:[.96,2],
  sauna:[.93,2],subway:[.96,3],palace:[.93,2],roof:[1.02,2],outdoor:[.94,0],beach:[.92,0],busan:[.94,0]}};
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\(\s*vec3 color\s*\)\s*\{\s*return color;\s*\}/,`
vec3 CustomToneMapping( vec3 color ) {
  float stands = floor( toneMappingExposure ) * .1;
  vec3 c = max( color, 0. ) * ( fract( toneMappingExposure ) * 2. );
  float far = smoothstep( 8.5, 15., 1. / gl_FragCoord.w );
  c *= 1. - stands * far;
  float m = max( c.r, max( c.g, c.b ) );
  float k = m > .7 ? ( .7 + .3 * ( 1. - exp( ( .7 - m ) / .3 ) ) ) / m : 1.;
  c *= k;
  c = mix( c, c * c * ( 3. - 2. * c ), .32 );
  float l = dot( c, vec3( .299, .587, .114 ) );
  float sat = max( c.r, max( c.g, c.b ) ) - min( c.r, min( c.g, c.b ) );
  c = mix( vec3( l ), c, 1.1 - .42 * smoothstep( .35, .95, sat ) );
  c *= 1. - .1 * smoothstep( .5, .95, sat );
  c += mix( vec3( -.004, .0, .016 ), vec3( .012, .004, -.010 ), smoothstep( .1, .8, l ) );
  return clamp( c, 0., 1. );
}`);
GRADE.ok=/float stands/.test(T.ShaderChunk.tonemapping_pars_fragment);
if(GRADE.ok) renderer.toneMapping=T.CustomToneMapping;
function gradeVenue(){ if(!GRADE.ok) return; const g=GRADE.v[VEN.cur]||[.92,2]; renderer.toneMappingExposure=GRADE.on?g[1]+Math.min(.495,g[0]/2+.0001):.5; }
{ const av=applyVenue; applyVenue=function(n){ const r=av(n); gradeVenue(); return r; }; }
// marks the player reads (ring, landing spot, target zone) keep their exact colours
[ballMat,ringMat,landMat,tactRingMat,tactDotMat].forEach(m=>{ m.toneMapped=false; });
