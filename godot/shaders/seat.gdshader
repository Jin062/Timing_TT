shader_type spatial;
render_mode unshaded;
// the empty seats: dark plastic, a little lighter on top and near the court
varying vec3 c;
void vertex() {
	vec3 n = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	c = vec3(0.035, 0.065, 0.19) * (0.55 + 0.9 * max(n.y, 0.0) + 0.35 * abs(n.x)) * (1.45 - 0.7 * smoothstep(6.0, 15.0, length(w.xz)));
}
void fragment() { ALBEDO = c; }
