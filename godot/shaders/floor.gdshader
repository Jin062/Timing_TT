shader_type spatial;
render_mode ambient_light_disabled, specular_disabled;
// baked light + live shadows + a mirrored picture of the players and the table, blurred with distance from the feet
uniform sampler2D baked : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D mirror : source_color, filter_linear, repeat_disable;
uniform float mirror_on = 0.0;
uniform float gloss = 0.35;
uniform float gain = 1.0;
uniform float rich = 0.0;           // deepens the red mat and lets it fall off towards the barriers
uniform float lamps = 1.0;
uniform vec3 tint = vec3(1.0);
uniform float shade = 0.6;
uniform vec3 lamp_tint : source_color = vec3(1.0, 0.95, 0.88);
varying vec3 wp;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	vec3 c = texture(baked, UV).rgb * gain * tint;
	float l = dot(c, vec3(0.3, 0.6, 0.1));
	float pool = 1.0 - 0.55 * smoothstep(1.5, 8.0, length(wp.xz * vec2(1.35, 1.0)));
	c = mix(c, max(mix(vec3(l), c, 1.18), 0.0) * pool, rich);
	float fres = 0.12 + 0.88 * pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	// lamps overhead leave long soft streaks on a polished floor
	vec3 v = normalize(wp - CAMERA_POSITION_WORLD);
	vec3 r = vec3(v.x, -v.y, v.z);
	vec2 hit = wp.xz + r.xz * ((8.0 - wp.y) / max(r.y, 0.05));
	vec2 cell = vec2(abs(abs(hit.x) - 4.4), abs(mod(hit.y + 1.2, 2.4) - 1.2));
	float lamp = exp(-cell.x * cell.x * 2.2) * exp(-cell.y * cell.y * 1.1) * step(abs(hit.y), 9.0);
	vec3 refl = lamp_tint * lamp * 0.55 * lamps;
	if (mirror_on > 0.5) {
		vec2 uv = vec2(SCREEN_UV.x, 1.0 - SCREEN_UV.y);
		float j = hash(floor(FRAGCOORD.xy)) - 0.5;
		vec4 m = vec4(0.0);
		for (int i = 0; i < 4; i++) m += texture(mirror, uv + vec2(j * 0.004, (float(i) - 1.5 + j) * 0.0045));
		m *= 0.25;
		refl = mix(refl, m.rgb, m.a);
		c *= 1.0 - m.a * gloss * 0.55;
	}
	ALBEDO = c * shade;
	EMISSION = c * (1.0 - shade) + refl * gloss * fres;
}
void light() {
	if (LIGHT_IS_DIRECTIONAL) DIFFUSE_LIGHT += vec3(ATTENUATION);
}
