shader_type spatial;
render_mode cull_disabled, diffuse_burley;
// one shader for everything a player wears: soft wrap light on skin, a sheen on hair, a cool rim from the hall's back light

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

void vertex() {
	wn = (MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz;
	lp = VERTEX;
}

void fragment() {
	vec3 c = tint.rgb;
	vec2 uv = flip ? vec2((UV.x < 0.5 ? 0.5 : 1.5) - UV.x, UV.y) : UV;
	if (use_tex) c *= texture(albedo_tex, uv).rgb;
	if (mirrored) NORMAL = -NORMAL;       // a mirrored body turns its faces inside out
	vec3 n = normalize(NORMAL);
	float f = pow(1.0 - clamp(dot(n, VIEW), 0.0, 1.0), 3.0);
	float up = normalize(wn).y;
	if (cloth > 0.5) {
		// fine knit: only where it is large enough on screen to see
		float w = fwidth(lp.y) * 900.0;
		float k = sin(lp.y * 900.0) * sin(lp.x * 900.0 + lp.z * 900.0);
		c *= 1.0 + 0.10 * k * clamp(1.0 - w, 0.0, 1.0);
	}
	ALBEDO = c;
	ROUGHNESS = hair > 0.5 ? 0.42 : rough;
	SPECULAR = skin > 0.5 ? 0.35 : cloth > 0.5 ? 0.18 : 0.5;
	EMISSION = vec3(0.30, 0.42, 0.75) * f * (0.25 + 0.75 * clamp(up + 0.3, 0.0, 1.0)) * rim * (cloth > 0.5 ? 0.55 : 0.40) * (eye > 0.5 ? 0.0 : 1.0);
	EMISSION += c * skin * vec3(0.10, 0.035, 0.02);
}
