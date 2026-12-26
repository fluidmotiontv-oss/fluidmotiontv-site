attribute vec3 a_position;
attribute vec3 a_normal;
attribute vec2 a_texcoord;

varying vec3 v_position;
varying vec3 v_normal;
varying vec2 v_texcoord;

void main() {
  v_position = a_position;
  v_normal = a_normal;
  v_texcoord = a_texcoord;
  gl_Position = vec4(a_position, 1.0);
}