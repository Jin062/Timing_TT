shader_type spatial;
render_mode unshaded;
uniform sampler2D strip : source_color, filter_linear_mipmap, repeat_enable;
uniform float len = 8.0;           // metres of board per picture
uniform vec3 back : source_color = vec3(0.02, 0.05, 0.22);
uniform vec3 ink : source_color = vec3(0.75, 0.9, 1.0);
uniform float speed = 0.35;
uniform float size = 8.0;
uniform float power = 1.0;
global uniform float excite;
void fragment() {
	float x = UV.x * size;
	float t = texture(strip, vec2((x + TIME * speed) / len, UV.y)).r;
	float px = 0.80 + 0.20 * step(0.25, fract(x * 40.0)) * step(0.25, fract(UV.y * 24.0));
	float wave = 0.5 + 0.5 * sin(x * 2.2 - TIME * 9.0);
	vec3 b = mix(back, vec3(0.05, 0.45, 0.8), clamp(excite * 1.4 - 0.2, 0.0, 1.0) * wave * 0.7);
	b *= 0.7 + 0.6 * (1.0 - UV.y);
	ALBEDO = mix(b, ink, t) * px * power;
}
