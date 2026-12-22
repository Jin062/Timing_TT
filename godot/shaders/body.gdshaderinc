// one shader for everything a player wears. Light from the hall above and the floor below, dimmed where the body shades
// itself (vertex colour red); skin lets red light through at the edge of the shade; hair has strands and a moving gleam.

global uniform vec3 hall_light;      // what comes from above and around
global uniform vec3 floor_light;     // what the floor sends back up
uniform vec4 tint : source_color = vec4(1.0);
uniform sampler2D albedo_tex : source_color, filter_linear_mipmap_anisotropic;
uniform bool use_tex = false;
uniform bool flip = false;
uniform bool mirrored = false;
uniform float rough = 0.7;
uniform float skin = 0.0;
uniform float cloth = 0.0;
uniform float hair = 0.0;
uniform float eye = 0.0;
uniform float rim = 1.0;
varying vec3 wn;
varying vec3 lp;
varying float open;
#ifndef LITE
varying vec3 along;
#endif

float hash(float x) { return fract(sin(x * 91.7) * 4375.85); }
float noise(float x) { float i = floor(x); float f = fract(x); return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f)); }

void vertex() {
	wn = (MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz;
	lp = VERTEX;
	open = COLOR.r;
}

void fragment() {
	vec3 c = tint.rgb;
	vec2 uv = flip ? vec2((UV.x < 0.5 ? 0.5 : 1.5) - UV.x, UV.y) : UV;
	if (use_tex) c *= texture(albedo_tex, uv).rgb;
	if (skin > 0.5) c = mix(vec3(dot(c, vec3(0.35, 0.5, 0.15))), c, 0.84);
	if (mirrored) NORMAL = -NORMAL;       // a mirrored body turns its faces inside out
	vec3 n = normalize(NORMAL);
	float f = pow(1.0 - clamp(dot(n, VIEW), 0.0, 1.0), 3.0);
	float up = normalize(wn).y;
	float shade = open;
	if (cloth > 0.5) {
		c = max(mix(vec3(dot(c, vec3(0.3, 0.6, 0.1))), c, 1.22), 0.0) * 0.94;      // the film curve washes strong dyes out
#ifndef LITE
		// fine knit: only where it is large enough on screen to see
		float w = fwidth(lp.y) * 900.0;
		float k = sin(lp.y * 900.0) * sin(lp.x * 900.0 + lp.z * 900.0);
		c *= 1.0 + 0.10 * k * clamp(1.0 - w, 0.0, 1.0);
#endif
	}
#ifdef LITE
	if (hair > 0.5) {
		float v = 1.0 - UV.y;
		c *= mix(0.50, 1.15, smoothstep(0.0, 0.5, v)) * (0.75 + 0.30 * fract(floor(UV.x) * 0.37));
		shade = 0.30 + 0.70 * shade;
	}
#else
	if (hair > 0.5) {
		float v = 1.0 - UV.y;            // 0 at the root, 1 at the tip
		float lock = floor(UV.x);
		float x = UV.x * 26.0 + lock * 7.0;
		float seen = clamp(1.0 - fwidth(x) * 0.7, 0.0, 1.0);
		float s = mix(0.5, 0.6 * noise(x) + 0.4 * noise(x * 2.7 + 5.0), seen);
		c = c * (0.40 + 0.95 * s) * (0.80 + 0.35 * hash(lock)) * mix(0.55, 1.15, smoothstep(0.0, 0.5, v)) + vec3(0.010, 0.009, 0.009) * s;
		vec3 dx = dFdx(VERTEX); vec3 dy = dFdy(VERTEX);
		vec3 t = dy * dFdx(UV.x) - dx * dFdy(UV.x);
		t = length(t) > 1e-9 ? normalize(t) : vec3(0.0, 1.0, 0.0);
		along = normalize(t + n * (s - 0.5) * 0.7);
		shade = 0.30 + 0.70 * shade;
	}
#endif
	ALBEDO = c;
	ROUGHNESS = rough;
	SPECULAR = 0.0;
	vec3 around = mix(floor_light, hall_light, 0.5 + 0.5 * up);
	vec3 dim = skin > 0.5 ? pow(vec3(shade), vec3(1.0, 1.25, 1.35)) : vec3(0.12 + 0.88 * shade);
	EMISSION = c * around * dim;
	EMISSION += vec3(0.30, 0.42, 0.75) * f * (0.25 + 0.75 * clamp(up + 0.3, 0.0, 1.0)) * rim * shade * (cloth > 0.5 ? 0.45 : 0.34) * (eye > 0.5 ? 0.0 : 1.0);
}

#ifdef LITE
void light() {
	vec3 w = skin > 0.5 ? vec3(0.34, 0.20, 0.15) : vec3(0.08 + 0.22 * hair + 0.4 * eye);
	DIFFUSE_LIGHT += clamp((dot(NORMAL, LIGHT) + w) / (1.0 + w), 0.0, 1.0) * LIGHT_COLOR / PI * ATTENUATION * (0.35 + 0.65 * open);
}
#else
void light() {
	vec3 L = LIGHT_COLOR / PI * ATTENUATION;
	float nl = dot(NORMAL, LIGHT);
	vec3 h = normalize(LIGHT + VIEW);
	float nh = clamp(dot(NORMAL, h), 0.0, 1.0);
	float edge = pow(1.0 - clamp(dot(VIEW, h), 0.0, 1.0), 4.0);
	float o = 0.35 + 0.65 * open;
	if (skin > 0.5) {
		vec3 w = vec3(0.34, 0.20, 0.15);
		DIFFUSE_LIGHT += clamp((nl + w) / (1.0 + w), 0.0, 1.0) * L * o;
		SPECULAR_LIGHT += (pow(nh, 14.0) * 0.07 + pow(nh, 60.0) * 0.10) * (1.0 + 4.0 * edge) * step(0.0, nl) * L * open;
	} else if (hair > 0.5) {
		DIFFUSE_LIGHT += clamp((nl + 0.3) / 1.3, 0.0, 1.0) * L * o;
		float a = dot(normalize(along - NORMAL * 0.10), h);
		float b = dot(normalize(along + NORMAL * 0.14), h);
		float g = pow(max(0.0, 1.0 - a * a), 45.0) * 0.055;
		float g2 = pow(max(0.0, 1.0 - b * b), 14.0) * 0.20;
		SPECULAR_LIGHT += (vec3(g) + ALBEDO * g2) * smoothstep(-0.1, 0.35, nl) * L * open;
	} else if (eye > 0.5) {
		DIFFUSE_LIGHT += clamp((nl + 0.5) / 1.5, 0.0, 1.0) * L * o;
		SPECULAR_LIGHT += pow(nh, 260.0) * 1.2 * L;
	} else {
		DIFFUSE_LIGHT += clamp((nl + 0.08) / 1.08, 0.0, 1.0) * L * o;
		SPECULAR_LIGHT += pow(nh, mix(60.0, 8.0, rough)) * mix(0.25, 0.035, rough) * step(0.0, nl) * L;
	}
}
#endif
