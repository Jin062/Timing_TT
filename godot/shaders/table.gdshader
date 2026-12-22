shader_type spatial;
render_mode ambient_light_disabled, specular_disabled;
// painted table top: deep blue, a soft gradient of the overhead lights, live shadows
uniform vec3 paint : source_color = vec3(0.03, 0.20, 0.62);
uniform float glint = 1.0;
varying vec3 wp;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	vec3 v = normalize(wp - CAMERA_POSITION_WORLD);
	vec2 hit = wp.xz + v.xz * (7.3 / max(-v.y, 0.06));
	vec2 cell = vec2(abs(hit.x) - 4.4, mod(hit.y + 1.2, 2.4) - 1.2);
	float lamp = exp(-cell.x * cell.x * 0.35) * exp(-cell.y * cell.y * 0.7);
	float mid = exp(-hit.x * hit.x * 0.10) * exp(-pow(abs(hit.y) - 2.9, 2.0) * 0.4);
	float fres = 0.05 + 0.6 * pow(1.0 - clamp(-v.y, 0.0, 1.0), 4.0);
	vec3 c = paint * (NORMAL.y > -2.0 ? 1.0 : 0.6);
	ALBEDO = c * 0.55;
	EMISSION = c * 0.45 + vec3(0.9, 0.95, 1.0) * (lamp + mid * 0.8) * fres * 0.55 * glint;
}
void light() { if (LIGHT_IS_DIRECTIONAL) DIFFUSE_LIGHT += vec3(ATTENUATION); }
