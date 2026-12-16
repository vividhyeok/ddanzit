// The simulation runs on a small grid. The GPU shades the same slopes used by the floating leaves.
export function createWaterGL(width: number, height: number, cols: number, rows: number) {
    const layer = document.createElement('canvas');
    const scale = Math.min(1, 900 / Math.max(width, height));
    layer.width = Math.max(1, Math.round(width * scale));
    layer.height = Math.max(1, Math.round(height * scale));
    const gl = layer.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) return;
    const releaseContext = () => gl.getExtension('WEBGL_lose_context')?.loseContext();
    const vertex = gl.createShader(gl.VERTEX_SHADER)!;
    const fragment = gl.createShader(gl.FRAGMENT_SHADER)!;
    gl.shaderSource(vertex, `
        attribute vec2 position;
        varying vec2 uv;
        void main() {
            uv = position * vec2(.5, -.5) + .5;
            gl_Position = vec4(position, 0., 1.);
        }`);
    gl.shaderSource(fragment, `
        precision mediump float;
        varying vec2 uv;
        uniform sampler2D slopes;
        uniform float time;
        uniform float aspect;

        float caustic(vec2 p) {
            float a = sin(p.x + sin(p.y * .87));
            float b = sin(p.y - cos(p.x * .74));
            return pow(max(0., 1. - abs(a + b) * 1.2), 7.);
        }

        void main() {
            vec2 slope = (texture2D(slopes, uv).rg - .502) * 2.;
            vec2 p = vec2((uv.x - .5) * aspect, uv.y - .5);
            vec2 fine = vec2(sin(p.x * 118. + p.y * 82. - time * .8),
                             cos(p.y * 108. - p.x * 73. + time * .62)) * .029;
            vec3 normal = normalize(vec3(-(slope * 1.5 + fine), 1.));
            vec3 view = normalize(vec3(p * .7 + vec2(.08, -.26), 1.));
            vec3 light = normalize(vec3(-.38, -.42, 1.));
            vec3 reflection = reflect(-view, normal);
            float fresnel = pow(1. - clamp(dot(normal, view), 0., 1.), 2.6);
            vec2 floorUV = p + slope * .048;
            float bed = caustic(floorUV * 43. + vec2(time * .17, -time * .13));
            float finer = caustic(floorUV.yx * 71. - time * .09);
            float pool = exp(-dot(p - vec2(-.12, -.17), p - vec2(-.12, -.17)) * 5.);
            vec3 base = mix(vec3(.025,.12,.15), vec3(.12,.36,.32), pool);
            base += vec3(.15,.30,.18) * (bed * .19 + finer * .07) * pool;
            float broad = pow(max(0., dot(reflection, light)), 15.);
            float gloss = pow(max(0., dot(reflection, light)), 105.);
            vec3 color = base + vec3(.27,.42,.35) * (broad*.22 + fresnel*.45);
            color += vec3(.94,.87,.65) * gloss * .58;
            gl_FragColor = vec4(color, 1.);
        }`);
    gl.compileShader(vertex);
    gl.compileShader(fragment);
    const program = gl.createProgram()!;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        releaseContext();
        return;
    }
    gl.useProgram(program);
    const buffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const timeLocation = gl.getUniformLocation(program, 'time');
    gl.uniform1f(gl.getUniformLocation(program, 'aspect'), width / height);

    return {
        draw(target: CanvasRenderingContext2D, slopes: Uint8Array, time: number) {
            if (gl.isContextLost()) return false;
            gl.uniform1f(timeLocation, time);
            gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, cols, rows, gl.RGBA, gl.UNSIGNED_BYTE, slopes);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            target.drawImage(layer, 0, 0, width, height);
            return true;
        },
        dispose() {
            gl.deleteTexture(texture);
            gl.deleteBuffer(buffer);
            gl.deleteProgram(program);
            releaseContext();
        },
    };
}
