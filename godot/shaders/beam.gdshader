shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled;
uniform vec3 tint : source_color = vec3(0.75, 0.85, 1.0);
uniform float power = 0.05;
void fragment() {
	float edge = pow(abs(dot(normalize(NORMAL), VIEW)), 2.2);
	ALBEDO = tint * edge * pow(1.0 - UV.y, 1.6) * power;
}
