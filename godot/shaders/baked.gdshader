shader_type spatial;
render_mode ambient_light_disabled, specular_disabled, cull_disabled;
// light baked in Blender; the only live light just takes the players' shadows out of it
uniform sampler2D baked : source_color, filter_linear_mipmap_anisotropic;
uniform float gain = 1.0;
uniform float shade = 0.55;
void fragment() {
	vec3 c = texture(baked, UV).rgb * gain;
	ALBEDO = vec3(0.0);
	ALBEDO = c * shade;
	EMISSION = c * (1.0 - shade);
}
void light() {
	if (LIGHT_IS_DIRECTIONAL) DIFFUSE_LIGHT += vec3(ATTENUATION);
}
