const vertexShaderSource = `
precision highp float;
attribute vec2 position;
varying vec2 vUv;

void main() {
  vUv = position * 0.5 + 0.5; // convert [-1,1] → [0,1]
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const fragmentShaderSource = `
precision highp float;

uniform sampler2D u_texture;
uniform float u_time;
uniform vec2 u_resolution;
uniform int u_glitch;
varying vec2 vUv;

float rand(vec2 p) {
  float t = floor(u_time * 20.0) / 10.0;
  return fract(sin(dot(p, vec2(t * 12.9898, t * 78.233))) * 43758.5453);
}

float noise(vec2 uv, float blockiness) {
  vec2 lv = fract(uv);
  vec2 id = floor(uv);
  float n1 = rand(id);
  float n2 = rand(id + vec2(1.0, 0.0));
  float n3 = rand(id + vec2(0.0, 1.0));
  float n4 = rand(id + vec2(1.0, 1.0));
  vec2 u = smoothstep(0.0, 1.0 + blockiness, lv);
  return mix(mix(n1, n2, u.x), mix(n3, n4, u.x), u.y);
}

float fbm(vec2 uv, float blockiness, float complexity) {
  float val = 0.0;
  float amp = 0.5;
  val += amp * noise(uv, blockiness); amp *= 0.5; uv *= complexity;
  val += amp * noise(uv, blockiness); amp *= 0.5; uv *= complexity;
  val += amp * noise(uv, blockiness); amp *= 0.5; uv *= complexity;
  val += amp * noise(uv, blockiness); amp *= 0.5; uv *= complexity;
  val += amp * noise(uv, blockiness); amp *= 0.5; uv *= complexity;
  val += amp * noise(uv, blockiness);
  return val;
}

const float glitchAmplitude = 0.2;
const float glitchNarrowness = 4.0;
const float glitchBlockiness = 2.0;
const float glitchMinimizer = 5.0;

void main() {
if (u_glitch == 0) {
    gl_FragColor = texture2D(u_texture, vUv);
    return;
  }
  vec2 uv = vUv;

  // aspect-correct uv2 (mirrors Shadertoy's a/uv2 derivation)
  vec2 a = vec2(uv.x * (u_resolution.x / u_resolution.y), uv.y);
  vec2 uv2 = vec2(a.x / u_resolution.x, exp(min(a.y, 5.0)));

  vec2 id = floor(uv * 8.0);

  float shift = glitchAmplitude * pow(
    fbm(uv2, glitchBlockiness, glitchNarrowness),
    glitchMinimizer
  );

  float scanline = abs(cos(uv.y * 400.0));
  scanline = smoothstep(0.0, 2.0, scanline);
  shift = smoothstep(0.00001, 0.2, shift);

  float colR = texture2D(u_texture, vec2(uv.x + shift, uv.y)).r * (1.0 - shift);
  float colG = texture2D(u_texture, vec2(uv.x - shift, uv.y)).g * (1.0 - shift)
             + rand(id) * shift;
  float colB = texture2D(u_texture, vec2(uv.x - shift, uv.y)).b * (1.0 - shift);

  vec3 f = vec3(colR, colG, colB) - (0.1 * scanline);

  gl_FragColor = vec4(f, 1.0);
}
`;



export class GLCanvas {
    glCanvas = null;
    canvas2D = null;
    gl = null;
    texture = null;

    constructor(canvas) {
        this.canvas2D = canvas;
        this.glCanvas = document.createElement('canvas');
        this.glCanvas.width = canvas.width;
        this.glCanvas.height = canvas.height;
        this.gl = this.glCanvas.getContext('webgl');

        matrix.appendChild(this.glCanvas);

        this.texture = this.gl.createTexture();
        this.gl.bindTexture(this.gl.TEXTURE_2D, this.texture);
        this.initSetUp();
    }
    initSetUp() {
        this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_S, this.gl.CLAMP_TO_EDGE);
        this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_T, this.gl.CLAMP_TO_EDGE);
        // gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

        this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MIN_FILTER, this.gl.NEAREST);
        this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MAG_FILTER, this.gl.NEAREST);

        this.gl.pixelStorei(this.gl.UNPACK_FLIP_Y_WEBGL, true);
        this.gl.pixelStorei(this.gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

        this.gl.bindTexture(this.gl.TEXTURE_2D, this.texture);
        this.gl.texImage2D(
            this.gl.TEXTURE_2D,
            0,
            this.gl.RGBA,
            this.gl.RGBA,
            this.gl.UNSIGNED_BYTE,
            this.canvas2D
        );

        // gl.enable(gl.BLEND);
        // gl.blendFunc(gl.ONE, gl.ONE);
        this.gl.disable(this.gl.BLEND);

        const vs = this.createShader(this.gl, this.gl.VERTEX_SHADER, vertexShaderSource);
        const fs = this.createShader(this.gl, this.gl.FRAGMENT_SHADER, fragmentShaderSource);

        const program = this.gl.createProgram();
        this.gl.attachShader(program, vs);
        this.gl.attachShader(program, fs);
        this.gl.linkProgram(program);
        this.gl.useProgram(program);

        this.buffer = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.buffer);

        this.gl.bufferData(
            this.gl.ARRAY_BUFFER,
            new Float32Array([
                -1, -1,
                1, -1,
                -1, 1,
                1, 1,
            ]),
            this.gl.STATIC_DRAW
        );

        this.position = this.gl.getAttribLocation(program, 'position');
        this.gl.enableVertexAttribArray(this.position);
        this.gl.vertexAttribPointer(this.position, 2, this.gl.FLOAT, false, 0, 0);


        this.timeLoc = this.gl.getUniformLocation(program, 'u_time');
        this.resLoc = this.gl.getUniformLocation(program, 'u_resolution');
        this.texLoc = this.gl.getUniformLocation(program, 'u_texture');
        this.shdGlitch = this.gl.getUniformLocation(program, 'u_glitch');
    }

    createShader(gl, type, source) {
        const shader = gl.createShader(type);
        this.gl.shaderSource(shader, source);
        this.gl.compileShader(shader);
        return shader;
    }

    renderGL(time, shadersGlitchAllowed) {
        // update texture from 2D canvas
        this.gl.bindTexture(this.gl.TEXTURE_2D, this.texture);
        this.gl.texSubImage2D(
            this.gl.TEXTURE_2D,
            0,
            0,
            0,
            this.gl.RGBA,
            this.gl.UNSIGNED_BYTE,
            this.canvas2D
        );

        // viewport
        this.gl.viewport(0, 0, this.glCanvas.width, this.glCanvas.height);

        // uniforms
        this.gl.uniform1f(this.timeLoc, time * 0.001);
        this.gl.uniform2f(this.resLoc, this.glCanvas.width, this.glCanvas.height);

        // bind texture
        this.gl.activeTexture(this.gl.TEXTURE0);
        this.gl.bindTexture(this.gl.TEXTURE_2D, this.texture);
        this.gl.uniform1i(this.texLoc, 0);
        this.gl.uniform1i(this.shdGlitch, shadersGlitchAllowed ? 1 : 0);

        // draw
        this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4);
    }
}


