import { makeGlitch } from "./makeGlitch";

const vertexShaderSource = `
attribute vec2 position;
varying vec2 vUv;

void main() {
  vUv = position * 0.5 + 0.5; // convert [-1,1] → [0,1]
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const fragmentShaderSource = `
precision mediump float;

uniform sampler2D u_texture;
varying vec2 vUv;

void main() {
  gl_FragColor = texture2D(u_texture, vUv);
}
`;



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


    const timeLoc = gl.getUniformLocation(program, 'time');
    const resLoc = gl.getUniformLocation(program, 'resolution');
    const texLoc = gl.getUniformLocation(program, 'u_texture');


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
            renderGL(now);
        }
    }
    requestAnimationFrame(draw);
}