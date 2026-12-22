// The whole crowd in a few draw calls. Each fan sits, claps or jumps up by comparing the hall's excitement with their own
// temper. UV and UV2 say where a spot is on the upright body, so hair, face and clothes are drawn sharply per pixel.
global uniform float excite;
uniform int pose = 0;              // 0 sitting, 1 arms up, 2 clapping
varying vec3 lit;
varying vec3 cool;
#ifdef LITE
varying flat float cuff;
varying flat vec3 tone_skin;
varying flat vec3 tone_shirt;
varying flat vec3 tone_pants;
varying flat vec3 tone_hair;
#else
varying flat vec4 who;
#endif
const vec3 SHIRT[12] = {vec3(.34,.05,.06), vec3(.05,.10,.28), vec3(.52,.53,.56), vec3(.035,.037,.045), vec3(.46,.36,.20), vec3(.07,.18,.15), vec3(.20,.12,.22), vec3(.12,.24,.36), vec3(.30,.17,.11), vec3(.20,.21,.24), vec3(.44,.42,.38), vec3(.07,.075,.10)};
const vec3 SKIN[5] = {vec3(.62,.41,.30), vec3(.54,.34,.24), vec3(.32,.18,.115), vec3(.68,.47,.36), vec3(.58,.38,.28)};
const vec3 HAIR[5] = {vec3(.018,.014,.013), vec3(.035,.022,.015), vec3(.10,.055,.028), vec3(.20,.195,.19), vec3(.022,.018,.017)};
void vertex() {
	float seed = INSTANCE_CUSTOM.x;
	float temper = INSTANCE_CUSTOM.y;
	float phase = INSTANCE_CUSTOM.z * 6.283;
	float kind = INSTANCE_CUSTOM.w;
	float up = smoothstep(temper, temper + 0.06, excite);
	bool mine = up > 0.5 ? (kind < 0.5 ? pose == 1 : pose == 2) : pose == 0;
	lit = vec3(0.0);
	cool = vec3(0.0);
	if (mine) {
		VERTEX.x *= 0.94 + 0.16 * fract(seed * 17.0);
#ifndef LITE
		float turn = (sin(TIME * (0.35 + 0.3 * seed) + phase * 3.0) * 0.35 + sin(phase) * 0.2) * smoothstep(1.50, 1.60, 1.0 - UV.y);
#endif
		if (pose == 0) {
			VERTEX.x += sin(TIME * 1.3 + phase) * 0.012 * VERTEX.y;
			VERTEX.z += (sin(TIME * 0.9 + phase * 2.0) * 0.010 + (seed - 0.5) * 0.12) * max(0.0, VERTEX.y - 0.55);
		} else if (pose == 1) {
			float j = abs(sin(TIME * (5.5 + 2.0 * seed) + phase));
			VERTEX.y += j * 0.13;
			VERTEX.x += sin(TIME * 6.0 + phase) * 0.05 * max(0.0, VERTEX.y - 1.1);
		} else {
			float k = sin(TIME * (13.0 + 3.0 * seed) + phase);
			if (VERTEX.y > 0.95 && VERTEX.z > 0.16) VERTEX.x *= 1.0 + 0.45 * k;
			VERTEX.y += abs(sin(TIME * 5.0 + phase)) * 0.03;
		}
#ifndef LITE
		VERTEX.x += turn * VERTEX.z * 0.25;     // a glance to the side
#endif
#ifdef LITE
	vec4
#endif
	who = vec4(fract(seed * 7.31), fract(seed * 37.0), fract(seed * 91.0), fract(seed * 53.0));
#ifdef LITE
	cuff = who.z > 0.55 ? 0.50 : 0.33;
	tone_skin = SKIN[int(who.y * 4.99)];
	tone_shirt = SHIRT[int(who.x * 11.99)];
	tone_hair = HAIR[int(who.z * 4.99)] + 0.012;
	tone_pants = mix(vec3(.02,.024,.04), vec3(.10,.095,.09), fract(who.w * 9.0));
#endif
	vec3 n = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	vec3 to = normalize(vec3(0.0, 3.0, 0.0) - w);
	float key = clamp(dot(n, to) * 0.6 + 0.4, 0.0, 1.0);
	float top = clamp(n.y, 0.0, 1.0);
	float near = 1.0 - smoothstep(6.0, 15.0, length(w.xz));
	float rim = pow(clamp(1.0 - abs(dot(n, normalize(CAMERA_POSITION_WORLD - w))), 0.0, 1.0), 2.5);
	float deep = pose == 0 ? mix(0.55, 1.0, smoothstep(0.35, 0.95, VERTEX.y)) : mix(0.45, 1.0, smoothstep(0.3, 1.2, VERTEX.y));     // the row in front keeps the light off their legs
	lit = (vec3(1.0, 0.92, 0.84) * key * (0.42 + 0.95 * near) + vec3(0.30, 0.42, 0.85) * (0.24 + 0.55 * top)) * 1.05 * deep;
	cool = vec3(0.05, 0.08, 0.20) * rim * (0.3 + 0.6 * top) * deep;
	} else {
		VERTEX = vec3(0.0);
	}
}
#ifdef LITE
void fragment() {        // the same people for slow devices: clothes, skin and hair without the fine marks
	float x = abs(UV.x); float y = 1.0 - UV.y; float z = 1.0 - UV2.y;
	vec3 c = y > 0.99 || x > 0.36 ? (x > cuff ? tone_skin : tone_shirt) : tone_pants;
	if (y > 1.56 && x < 0.16) c = y > (z < -0.05 ? 1.795 : 1.665) ? tone_hair : z < -0.06 && abs(y - 1.727) < 0.006 && abs(x - 0.031) < 0.012 ? tone_hair : tone_skin;
	ALBEDO = c * lit + cool;
}
#else
void fragment() {
	float x = abs(UV.x); float y = 1.0 - UV.y; float z = 1.0 - UV2.y;     // sideways, height, depth (the face is at about -0.12)
	vec3 skin = SKIN[int(who.y * 4.99)];
	vec3 hair = HAIR[int(who.z * 4.99)];
	vec3 shirt = SHIRT[int(who.x * 11.99)];
	vec3 other = SHIRT[int(fract(who.x * 5.0 + who.w) * 11.99)];
	float px = max(fwidth(y), 0.002);
	float style = who.w;
	// clothes: tees, open jackets, stripes, chest bands; some sleeves are long
	vec3 c = shirt;
	if (style < 0.25) c = mix(other, shirt, smoothstep(0.035, 0.035 + px, x + step(0.0, z) * 1.0));
	else if (style < 0.40) c = mix(shirt, other, smoothstep(0.3, 0.6, abs(fract(y * 14.0) - 0.5) * 2.0) * clamp(1.0 - px * 30.0, 0.0, 1.0) + 0.5 * clamp(px * 30.0, 0.0, 1.0));
	else if (style < 0.55) c = mix(shirt, other, smoothstep(1.30, 1.30 + px, y) * (1.0 - smoothstep(1.38, 1.38 + px, y)));
	float cuff = style < 0.25 || who.z > 0.55 ? 0.50 : 0.33;
	c = mix(c, skin, smoothstep(cuff, cuff + px, x));
	vec3 pants = mix(vec3(.02,.024,.04), vec3(.10,.095,.09), fract(style * 9.0));
	if (x < 0.36) c = mix(pants, c, smoothstep(0.99, 0.99 + px, y));
	if (y < 0.09) c = vec3(0.25);
	// neck and face
	float neck = 1.545 + 0.03 * smoothstep(-0.06, 0.06, z) + (style < 0.25 ? 0.02 : 0.0);
	c = mix(c, skin * (0.80 + 0.20 * smoothstep(1.60, 1.66, y)), smoothstep(neck, neck + px, y) * step(x, 0.16));
	if (y > 1.60 && z < -0.04) {
		float soft = max(px, 0.004);
		float ex = length(vec2((x - 0.031) * 0.55, y - 1.727));
		c = mix(c, vec3(0.03, 0.022, 0.02), 0.80 * (1.0 - smoothstep(0.0045, 0.0045 + soft * 0.8, ex)));
		c = mix(c, hair, 0.55 * clamp(1.6 - px * 90.0, 0.0, 1.0) * (1.0 - smoothstep(0.0025, 0.0025 + soft, abs(y - 1.752 + x * 0.10))) * smoothstep(0.012, 0.018, x) * (1.0 - smoothstep(0.044, 0.052, x)));
		c = mix(c, skin * vec3(0.80, 0.52, 0.50), 0.8 * (1.0 - smoothstep(0.005, 0.005 + soft, abs(y - 1.655))) * (1.0 - smoothstep(0.018, 0.026, x)));
		c *= 1.0 - 0.18 * (1.0 - smoothstep(0.0, 0.012, abs(y - 1.687))) * (1.0 - smoothstep(0.008, 0.016, x));
	}
	// hair: short, long, a cap, or hardly any
	float front = mix(1.788, 1.772, fract(who.z * 7.0));
	float low = who.y > 0.55 ? 1.56 : 1.665;
	front += 0.020 - x * x * 7.0 + 0.006 * sin(UV.x * 160.0 + who.z * 40.0);     // rounder over the forehead, uneven at the edge
	float line = mix(front, low, smoothstep(-0.085, -0.015 + (who.y > 0.55 ? 0.0 : 0.03), z));
	float h = smoothstep(line, line + max(px, 0.006), y) * step(x, 0.16);
	if (who.y > 0.55) h = max(h, step(1.47, y) * smoothstep(0.0, 0.02, z) * step(x, 0.12));
	vec3 crown = who.z > 0.86 ? other * 0.9 : hair * (0.8 + 0.5 * sin(UV.x * 210.0 + z * 120.0) * clamp(1.0 - px * 60.0, 0.0, 1.0)) + 0.012;
	c = mix(c, crown, h);
	ALBEDO = c * lit + cool;
}
#endif
