import { makeGlitch } from "./makeGlitch";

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


// const fragmentShaderSource = `
// precision mediump float;

// uniform sampler2D u_texture;
// uniform float u_time;
// uniform vec2 u_resolution;
// varying vec2 vUv;

// // --- Vladimir Storm's tape noise ---

// vec4 hash42(vec2 p) {
//   vec4 p4 = fract(vec4(p.xyxy) * vec4(443.8975, 397.2973, 491.1871, 470.7827));
//   p4 += dot(p4.wzxy, p4 + 19.19);
//   return fract(vec4(p4.x * p4.y, p4.x * p4.z, p4.y * p4.w, p4.x * p4.w));
// }

// float hash(float n) {
//   return fract(sin(n) * 43758.5453123);
// }

// float noiseF(in vec3 x) {
//   vec3 p = floor(x);
//   vec3 f = fract(x);
//   f = f * f * (3.0 - 2.0 * f);
//   float n = p.x + p.y * 57.0 + 113.0 * p.z;
//   return mix(
//     mix(mix(hash(n + 0.0),   hash(n + 1.0),   f.x),
//         mix(hash(n + 57.0),  hash(n + 58.0),  f.x), f.y),
//     mix(mix(hash(n + 113.0), hash(n + 114.0), f.x),
//         mix(hash(n + 170.0), hash(n + 171.0), f.x), f.y),
//     f.z
//   );
// }

// float tapeNoise(vec2 p) {
//   float y = p.y;
//   float s = u_time * 2.0;
//   float v = noiseF(vec3(y * 0.01  + s,          1.0, 1.0))
//           * noiseF(vec3(y * 0.011 + 1000.0 + s,  1.0, 1.0))
//           * noiseF(vec3(y * 0.51  + 421.0  + s,  1.0, 1.0));

//   v *= hash42(vec2(p.x + u_time * 0.01, p.y)).x + 0.3;
//   v = pow(v + 0.3, 1.0);
//   if (v < 0.7) v = 0.0;
//   return v;
// }

// void main() {
//   // scanline quantisation (Shadertoy's uv = floor(...) trick)
//   float linesN = 240.0;
//   float one_y = u_resolution.y / linesN;
//   vec2 scanUv = floor(vUv * u_resolution / one_y) * one_y / u_resolution;

//   float noise = tapeNoise(scanUv * u_resolution);

//   vec4 texColor = texture2D(u_texture, vUv); // your matrix canvas, unquantised

//   // blend: add noise as a bright overlay so it sits on top of the green rain
//   gl_FragColor = texColor + vec4(vec3(noise * 0.35), 0.0);
// }
// `;

// const fragmentShaderSource = `
// precision mediump float;

// uniform sampler2D u_texture;
// varying vec2 vUv;

// void main() {
//   gl_FragColor = texture2D(u_texture, vUv);
// }
// `;



export const printMatrix = (figure, symbolsPositions, redSymbols, figcaption, blockquote, pByWords) => {
    // figure = []; figureDimensions.x, figureDimensions.right, figureDimensions.right - figureDimensions.x
    // symbolsPositions = []; //index, isWhiteSpace, x, y, right, bottom

    const quoteDimensions = figure.getBoundingClientRect();
    let canvas = matrix.appendChild(document.createElement('canvas'));
    let context = canvas.getContext('2d');
    context.globalCompositeOperation = 'lighter';
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    canvas.style.display = 'none';

    const textStrip = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
    let render = 0;
    let allowGlitch = true;
    let shadersGlitch = false;
    const maxStripCount = 60;




    const glCanvas = document.createElement('canvas');
    glCanvas.width = canvas.width;
    glCanvas.height = canvas.height;

    const gl = glCanvas.getContext('webgl');

    matrix.appendChild(glCanvas);

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);

    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    // gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);




    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        canvas
    );

    // gl.enable(gl.BLEND);
    // gl.blendFunc(gl.ONE, gl.ONE);
    gl.disable(gl.BLEND);

    function createShader(gl, type, source) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        return shader;
    }

    const vs = createShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
    const fs = createShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource);

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.useProgram(program);



    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);

    gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([
            -1, -1,
            1, -1,
            -1, 1,
            1, 1,
        ]),
        gl.STATIC_DRAW
    );

    const position = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);


    const timeLoc = gl.getUniformLocation(program, 'u_time');
    const resLoc = gl.getUniformLocation(program, 'u_resolution');
    const texLoc = gl.getUniformLocation(program, 'u_texture');
    const shdGlitch = gl.getUniformLocation(program, 'u_glitch');


    function renderGL(time) {
        // update texture from 2D canvas
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texSubImage2D(
            gl.TEXTURE_2D,
            0,
            0,
            0,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            canvas
        );

        // viewport
        gl.viewport(0, 0, glCanvas.width, glCanvas.height);

        // uniforms
        gl.uniform1f(timeLoc, time * 0.001);
        gl.uniform2f(resLoc, glCanvas.width, glCanvas.height);

        // bind texture
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.uniform1i(texLoc, 0);
        gl.uniform1i(shdGlitch, shadersGlitch ? 1 : 0);

        // draw
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        // gl.clear(gl.COLOR_BUFFER_BIT);
    }





    const stripsCounted = Math.floor(canvas.width / 25);
    const stripCount = Math.min(maxStripCount, stripsCounted);

    const stripX = [];
    const stripY = [];
    const dY = [];
    const stripYHypothetic = [];
    const stripFontSize = [];  // from 8px incl up to 27px incl
    const fontSizeCompensator = [];
    let stripLength = 25;
    let allowNewStringCreate = true;
    let allowSwitchTimer = true;
    let printedSymbolsNumber = 0;
    const stripesLength = [];

    const symbolsBelongsToStrips = new Array(stripCount);
    const symbolsTobeStripped = symbolsPositions.filter((el) => {
        // if symbol not whitespace
        return !el[1];
    }).map(symb => symb[0]);
    const symbolsCountNoSpaces = symbolsTobeStripped.length;

    //allows to reduce strips cutting
    const cutStrips = [];
    const stripsInFigureZone = [];

    const showStripped = (symbolNumber) => {
        const p = figure.firstElementChild.firstElementChild.children;
        p[symbolNumber]?.classList.add('display');
    }
    const showAuthor = () => {
        setTimeout(() => figcaption.classList.add('display'), 1000)

    }
    const checkIfInFigureZone = (i) => {
        if (stripX[i] > quoteDimensions.x && stripX[i] < quoteDimensions.right) {
            stripsInFigureZone[i] = true;
            return true;
        } else {
            return false;
        }
    }
    const stripXCorrect = (i) => {
        // symbolsPositions = []; //index, isWhiteSpace, x, y, right, bottom
        if (checkIfInFigureZone(i)) {
            const randomStrip = Math.floor(Math.random() * symbolsTobeStripped.length);
            if (!symbolsTobeStripped.length) return;
            const workIndex = symbolsTobeStripped[randomStrip];
            //correct position by half symbol width 
            stripX[i] = symbolsPositions[workIndex][4] - (symbolsPositions[workIndex][4] - symbolsPositions[workIndex][2]) / 2;
            symbolsBelongsToStrips[i] = symbolsPositions[workIndex][0];
            symbolsTobeStripped.splice(randomStrip, 1);
        }
    }
    const prepareStrips = (i) => {
        const inFigureZone = checkIfInFigureZone(i);
        if (inFigureZone && !symbolsTobeStripped.length)
            return;
        stripX[i] = Math.floor(Math.random() * canvas.width);
        stripXCorrect(i);
        stripesLength[i] = stripLength;
        stripY[i] = -100;
        stripYHypothetic[i] = -100;
        cutStrips[i] = true;
        dY[i] = Math.floor(Math.random() * 7) + 3;
        let randomFontSize = Math.floor(Math.random() * 20) + 8;
        stripFontSize[i] = randomFontSize;
        fontSizeCompensator[i] = 28 - randomFontSize; //28 p font size in css

    }
    //first strips data
    for (let i = 0; i < stripCount; i++) {
        prepareStrips(i);
        stripsInFigureZone.push(false)
    }

    const theColors = ['#cefbe4', '#81ec72', '#5cd646', '#54d13c', '#4ccc32', '#43c728', '#db0000'];
    function drawStrip(x, y, stripLength, stripNumber) {
        for (let k = 0; k < stripLength; k++) {
            let randChar = textStrip[Math.floor(Math.random() * textStrip.length)];
            (Math.floor(Math.random() * 10) < 5) && (randChar = randChar.toLowerCase());
            if (context.fillText) {
                switch (k) {
                    case 0:
                        if (stripX[stripNumber] > quoteDimensions.x && stripX[stripNumber] < quoteDimensions.right && redSymbols.includes(symbolsBelongsToStrips[stripNumber])) {
                            context.fillStyle = theColors[6];
                        } else {
                            context.fillStyle = theColors[0];
                        }
                        break;
                    case 1:
                        context.fillStyle = theColors[1];
                        break;
                    case 3:
                        context.fillStyle = theColors[2];
                        break;
                    case 7:
                        context.fillStyle = theColors[3];
                        break;
                    case 13:
                        context.fillStyle = theColors[4];
                        break;
                    case 17:
                        context.fillStyle = theColors[5];
                        break;
                }
                context.fillText(randChar, x, y);
            }
            y -= stripFontSize[k];
        }
    }

    const SPEED = 0.6;
    let lastTime = performance.now();
    let frameSkip = 0;

    function draw(now) {
        const delta = (now - lastTime) / 16.67; // normalize to ~60fps
        lastTime = now;
        frameSkip++;
        if (frameSkip % 2 !== 0) {
        renderGL(now);
            requestAnimationFrame(draw);
            return;
        }


        // clear the canvas and set the properties
        context.clearRect(0, 0, canvas.width, canvas.height);
        const blurAmount = 8;
        context.shadowBlur = blurAmount;
        context.shadowColor = '#94f475';
        for (let j = 0; j < stripCount; j++) {
            context.font = 'italic ' + stripFontSize[j] + 'px Georgia';
            context.textBaseline = 'top';
            context.textAlign = 'center';
            if (stripY[j] > canvas.height + 400 && allowNewStringCreate) {
                prepareStrips(j);
            }
            else if (checkIfInFigureZone(j)) {
                let lowestPosition = -90;

                if (symbolsBelongsToStrips[j] !== undefined) {
                    lowestPosition = symbolsPositions[symbolsBelongsToStrips[j]][3] + fontSizeCompensator[j] / 2 + 8;
                }
                if (stripY[j] > lowestPosition) {
                    if (cutStrips[j]) {
                        stripesLength[j] -= delta;
                    };
                    cutStrips[j] = !cutStrips[j];
                    stripY[j] -= dY[j];
                    // show symbol if strips length = 1
                    if (stripesLength[j] <= 1) {
                        showStripped(symbolsBelongsToStrips[j]);
                        printedSymbolsNumber++;
                    }
                }
                if (stripesLength[j] < 0 && stripYHypothetic[j] > (canvas.height + 400) && allowNewStringCreate) {

                    prepareStrips(j);
                }
            };
            drawStrip(stripX[j], stripY[j], stripesLength[j], j);
            stripY[j] += dY[j] * delta * SPEED;
            stripYHypothetic[j] += dY[j] * delta * SPEED;
            // stripYHypothetic[j] += dY[j] * delta * SPEED;
        }
        
        
        if (symbolsTobeStripped.length === 0) {
            allowNewStringCreate = false;
        };
        if (stripYHypothetic.every(el => el > canvas.height && allowGlitch)) {
            shadersGlitch = true;
            allowGlitch = false;
            makeGlitch(blockquote, figcaption, pByWords);
        }
        if (stripYHypothetic.every(el => el > canvas.height + 500)) {
            allowSwitchTimer = false;
        }
        if (printedSymbolsNumber / 2 >= symbolsCountNoSpaces)
            showAuthor();
        
        if (allowSwitchTimer) {
            requestAnimationFrame(draw)
        }
        renderGL(now);
    }
    requestAnimationFrame(draw);
}