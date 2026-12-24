// Keep directory links usable when opening the site from disk.
if (location.protocol === 'file:') {
  for (const link of document.links) {
    if (link.protocol === 'file:' && link.pathname.endsWith('/')) {
      link.pathname += 'index.html';
    }
  }
}

const ticker = document.querySelector('.ticker');
if (ticker) {
  const title = ticker.firstElementChild;
  // The animation advances by one of four equal repeats.
  for (let i = 1; i < 4; i++) ticker.append(title.cloneNode(true));
}

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
if (!reduceMotion.matches && 'IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('enter');
        reveal.unobserve(entry.target);
      }
    }
  });
  document.querySelectorAll('.job, .project-card, .statement, article img').forEach(element => {
    reveal.observe(element);
  });
}

// Reuse a single viewport-sized canvas, regardless of document height.
function drawLight(scene) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return;

  const program = gl.createProgram();
  function attach(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER, `
    attribute vec2 position;
    varying vec2 uv;
    void main() {
      uv = position * 0.5 + 0.5;
      gl_Position = vec4(position, 0.0, 1.0);
    }
  `);
  attach(gl.FRAGMENT_SHADER, `
    precision highp float;
    varying vec2 uv;
    uniform float t;
    uniform vec2 pointer;
    void main() {
      vec2 p = vec2(uv.x, 1.0 - uv.y) + pointer;
      float curl = sin(7.0 * p.y - t) * 0.09 + 0.10 * sin(6.0 * p.x + t);
      float x = p.x + curl + 0.06 * sin(13.0 * (p.y + curl) + t);
      float line = 0.25 + 0.58 * x + 0.09 * sin(8.0 * x - t);
      float d = p.y - line + 0.05 * sin(16.0 * x + 2.0 * t);
      float width = 0.04 + 0.12 * (0.5 + 0.5 * sin(10.0 * x + t));
      float side = smoothstep(0.1, 0.5, abs(p.x - 0.5));
      float edge = exp(-abs(d) * 215.0);
      float glow = exp(-abs(d) * 28.0);
      float fabric = exp(-pow(abs(d / width), 2.0)) * smoothstep(0.0, 0.17, abs(d));
      float warmth = 0.55 * edge + 0.28 * glow + 1.4 * fabric;
      vec3 red = vec3(0.76, 0.18, 0.036);
      vec3 color = red * warmth * (0.5 + 0.6 * side);
      color += vec3(0.33, 0.08, 0.01) * side * exp(-abs(d) * 7.0);
      gl_FragColor = vec4(color, 1.0);
    }
  `);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  scene.append(canvas);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const time = gl.getUniformLocation(program, 't');
  const offset = gl.getUniformLocation(program, 'pointer');
  let x = 0, y = 0, pointerX = 0, pointerY = 0;
  let frame;
  function paint(ms) {
    x += (pointerX - x) * 0.045;
    y += (pointerY - y) * 0.045;
    gl.uniform2f(offset, x, y);
    gl.uniform1f(time, ms * 0.00027);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!document.hidden && !reduceMotion.matches) frame = requestAnimationFrame(paint);
  }
  function update() {
    cancelAnimationFrame(frame);
    if (!document.hidden) paint(performance.now());
  }
  function resize() {
    canvas.width = Math.min(1440, canvas.clientWidth);
    canvas.height = Math.min(940, canvas.clientHeight);
    gl.viewport(0, 0, canvas.width, canvas.height);
    update();
  }
  window.addEventListener('pointermove', event => {
    pointerX = (event.clientX / innerWidth - 0.5) * 0.08;
    pointerY = (event.clientY / innerHeight - 0.5) * 0.08;
  });
  window.addEventListener('resize', resize);
  reduceMotion.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
  resize();
}

const scene = document.createElement('div');
scene.className = 'ambient';
scene.setAttribute('aria-hidden', 'true');
document.body.prepend(scene);
drawLight(scene);
