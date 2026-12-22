shader_type spatial;
render_mode unshaded, cull_back;
// The whole crowd in a few draw calls. Each fan sits, claps or jumps up by comparing the hall's excitement with their own temper.
global uniform float excite;
uniform int pose = 0;              // 0 sitting, 1 arms up, 2 clapping
varying vec3 col;
const vec3 SHIRT[10] = {vec3(.45,.05,.07), vec3(.06,.14,.42), vec3(.62,.64,.70), vec3(.05,.05,.07), vec3(.60,.38,.06), vec3(.07,.30,.24), vec3(.34,.12,.38), vec3(.08,.30,.48), vec3(.50,.20,.08), vec3(.28,.30,.36)};
const vec3 SKIN[4] = {vec3(.62,.40,.29), vec3(.50,.30,.20), vec3(.30,.16,.10), vec3(.70,.47,.36)};
const vec3 HAIR[4] = {vec3(.02,.016,.014), vec3(.06,.035,.02), vec3(.16,.09,.04), vec3(.20,.20,.21)};
void vertex() {
	float seed = INSTANCE_CUSTOM.x;
	float temper = INSTANCE_CUSTOM.y;
	float phase = INSTANCE_CUSTOM.z * 6.283;
	float kind = INSTANCE_CUSTOM.w;
	float up = smoothstep(temper, temper + 0.06, excite);
	bool mine = up > 0.5 ? (kind < 0.5 ? pose == 1 : pose == 2) : pose == 0;
	if (!mine) {
		VERTEX = vec3(0.0);
	} else if (pose == 0) {
		VERTEX.x += sin(TIME * 1.3 + phase) * 0.012 * VERTEX.y;
		VERTEX.z += sin(TIME * 0.9 + phase * 2.0) * 0.010 * VERTEX.y;
	} else if (pose == 1) {
		float j = abs(sin(TIME * (6.5 + seed) + phase));
		VERTEX.y += j * 0.13;
		VERTEX.x += sin(TIME * 6.0 + phase) * 0.05 * max(0.0, VERTEX.y - 1.1);
	} else {
		float k = sin(TIME * (13.0 + 3.0 * seed) + phase);
		if (VERTEX.y > 0.95 && VERTEX.z > 0.16) VERTEX.x *= 1.0 + 0.45 * k;
		VERTEX.y += abs(sin(TIME * 5.0 + phase)) * 0.03;
	}
	vec3 m = COLOR.rgb;
	int si = int(floor(seed * 9.99));
	int ki = int(floor(fract(seed * 37.0) * 3.99));
	int hi = int(floor(fract(seed * 91.0) * 3.99));
	vec3 pants = mix(vec3(.03,.035,.06), vec3(.12,.12,.14), fract(seed * 53.0));
	col = SHIRT[si] * m.r + SKIN[ki] * m.g + HAIR[hi] * m.b + pants * clamp(1.0 - m.r - m.g - m.b, 0.0, 1.0);
	vec3 n = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	vec3 to = normalize(vec3(0.0, 3.0, 0.0) - w);
	float key = clamp(dot(n, to) * 0.6 + 0.4, 0.0, 1.0);
	float top = clamp(n.y, 0.0, 1.0);
	float near = 1.0 - smoothstep(6.0, 17.0, length(w.xz));
	float rim = pow(clamp(1.0 - abs(dot(n, normalize(CAMERA_POSITION_WORLD - w))), 0.0, 1.0), 2.5);
	col = max(col, vec3(0.03, 0.032, 0.045));
	col *= vec3(1.0, 0.92, 0.84) * key * (0.75 + 1.3 * near) + vec3(0.35, 0.50, 1.0) * (0.45 + 0.9 * top);
	col *= 0.62;
	col += vec3(0.05, 0.08, 0.20) * rim * (0.4 + 0.6 * top);
}
void fragment() { ALBEDO = col; }
