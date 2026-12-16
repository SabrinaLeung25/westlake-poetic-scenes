const exhibition = document.querySelector("#exhibition");
const mediaFrame = document.querySelector("#mediaFrame");
const scenes = [...document.querySelectorAll(".scene")];
const textPanels = [...document.querySelectorAll(".text-panel")];
const dots = [...document.querySelectorAll(".scene-dot")];
const sceneTrigger = document.querySelector("#sceneTrigger");
const previousScene = document.querySelector("#previousScene");
const nextScene = document.querySelector("#nextScene");
const replayPoem = document.querySelector("#replayPoem");
const sceneNumber = document.querySelector("#sceneNumber");
const sceneName = document.querySelector("#sceneName");
const sceneCaption = document.querySelector("#sceneCaption");
const sceneAnnouncement = document.querySelector("#sceneAnnouncement");
const clickCueText = document.querySelector("#clickCueText");
const willowVideo = document.querySelector("#willowVideo");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const sceneDetails = [
  {
    name: "断桥残雪",
    caption: "《断桥残雪》· 图卷局部",
    ratio: "ratio-panorama",
    action: "点击查看雪后的西湖",
  },
  {
    name: "断桥残雪 · 雪西湖",
    caption: "雪落西湖 · 御题诗",
    ratio: "ratio-square",
    action: "点击查看柳浪闻莺古画",
  },
  {
    name: "柳浪闻莺",
    caption: "《柳浪闻莺》· 图卷局部",
    ratio: "ratio-garden",
    action: "点击查看风中的柳浪闻莺",
  },
  {
    name: "柳浪闻莺 · 风过柳梢",
    caption: "风过柳浪 · 御题诗",
    ratio: "ratio-photo",
    action: "点击重读柳浪题诗",
  },
];

let currentScene = 0;
let transitionLocked = false;

function preparePoems() {
  document.querySelectorAll(".poem").forEach((poem) => {
    let characterIndex = 0;
    poem.querySelectorAll(".poem-line").forEach((line) => {
      const text = line.textContent;
      line.textContent = "";
      [...text].forEach((character) => {
        const span = document.createElement("span");
        span.className = "poem-char";
        span.textContent = character;
        span.style.setProperty("--char-index", characterIndex);
        line.append(span);
        characterIndex += 1;
      });
    });
  });
}

function restartPoem(index) {
  const poem = scenes[index].querySelector(".poem");
  if (!poem) return;
  poem.classList.remove("is-writing");
  void poem.offsetWidth;
  poem.classList.add("is-writing");
  if (index === 3 && !reducedMotion.matches && willowVideo.readyState >= 2) {
    willowVideo.currentTime = 0;
    willowVideo.play().catch(() => {});
  }
}

function syncMedia(index) {
  if (index === 1) snow.start();
  else snow.stop();

  if (index === 3 && !reducedMotion.matches) {
    if (!willowVideo.classList.contains("is-ready")) willowSway.start();
    willowVideo.play().catch(() => willowSway.start());
  } else {
    willowVideo.pause();
    willowSway.stop();
  }
}

function showScene(nextIndex, announce = true) {
  const boundedIndex = Math.max(0, Math.min(sceneDetails.length - 1, nextIndex));
  if (boundedIndex === currentScene && announce) {
    restartPoem(boundedIndex);
    return;
  }

  currentScene = boundedIndex;
  const detail = sceneDetails[currentScene];
  exhibition.dataset.scene = String(currentScene);
  mediaFrame.classList.remove("ratio-panorama", "ratio-garden", "ratio-square", "ratio-photo");
  mediaFrame.classList.add(detail.ratio);

  scenes.forEach((scene, index) => {
    const active = index === currentScene;
    scene.classList.toggle("is-active", active);
    scene.setAttribute("aria-hidden", String(!active));
  });

  textPanels.forEach((panel, index) => {
    const active = index === currentScene;
    panel.classList.toggle("is-active", active);
    panel.setAttribute("aria-hidden", String(!active));
  });

  dots.forEach((dot, index) => {
    const active = index === currentScene;
    dot.classList.toggle("is-active", active);
    if (active) dot.setAttribute("aria-current", "step");
    else dot.removeAttribute("aria-current");
  });

  sceneNumber.textContent = String(currentScene + 1).padStart(2, "0");
  sceneName.textContent = detail.name;
  sceneCaption.textContent = detail.caption;
  sceneTrigger.setAttribute("aria-label", detail.action);
  clickCueText.textContent = currentScene === 3 ? "重读题诗" : "点击画面";
  previousScene.disabled = currentScene === 0;
  nextScene.disabled = currentScene === sceneDetails.length - 1;
  replayPoem.hidden = currentScene !== 1 && currentScene !== 3;

  syncMedia(currentScene);
  restartPoem(currentScene);
  if (announce) sceneAnnouncement.textContent = `第${currentScene + 1}景，${detail.name}`;
}

sceneTrigger.addEventListener("click", () => {
  if (transitionLocked) return;
  if (currentScene < sceneDetails.length - 1) {
    transitionLocked = true;
    showScene(currentScene + 1);
    window.setTimeout(() => {
      transitionLocked = false;
    }, 420);
  } else {
    restartPoem(currentScene);
  }
});

previousScene.addEventListener("click", () => showScene(currentScene - 1));
nextScene.addEventListener("click", () => showScene(currentScene + 1));
replayPoem.addEventListener("click", () => restartPoem(currentScene));

dots.forEach((dot) => {
  dot.addEventListener("click", () => showScene(Number(dot.dataset.go)));
});

document.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === "ArrowRight" && currentScene < sceneDetails.length - 1) {
    event.preventDefault();
    showScene(currentScene + 1);
  }
  if (event.key === "ArrowLeft" && currentScene > 0) {
    event.preventDefault();
    showScene(currentScene - 1);
  }
});

willowVideo.addEventListener("canplay", () => {
  willowVideo.classList.add("is-ready");
  willowSway.stop();
  if (currentScene === 3 && !reducedMotion.matches) willowVideo.play().catch(() => {});
});

willowVideo.addEventListener("error", () => {
  willowVideo.classList.remove("is-ready");
  if (currentScene === 3) willowSway.start();
});

reducedMotion.addEventListener("change", () => syncMedia(currentScene));

class Snowfall {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");
    this.flakes = [];
    this.frame = null;
    this.lastTime = 0;
    this.running = false;
    this.sprite = document.createElement("canvas");
    this.makeSprite();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this.pause();
      else if (this.running) this.resume();
    });
  }

  makeSprite() {
    this.sprite.width = 32;
    this.sprite.height = 32;
    const context = this.sprite.getContext("2d");
    const gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.32, "rgba(255,255,255,.9)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 32, 32);
  }

  resize() {
    const bounds = this.canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.width = bounds.width;
    this.height = bounds.height;
    this.canvas.width = Math.max(1, Math.round(bounds.width * ratio));
    this.canvas.height = Math.max(1, Math.round(bounds.height * ratio));
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = Math.max(45, Math.min(125, Math.round((this.width * this.height) / 4400)));
    this.flakes = Array.from({ length: count }, () => this.createFlake(true));
  }

  createFlake(initial = false) {
    const depth = Math.random();
    return {
      x: Math.random() * this.width,
      y: initial ? Math.random() * this.height : -8,
      radius: 0.65 + depth * 2.1,
      speed: 9 + depth * 24,
      drift: -4 + Math.random() * 12,
      phase: Math.random() * Math.PI * 2,
      frequency: 0.35 + Math.random() * 0.65,
      opacity: 0.24 + depth * 0.58,
    };
  }

  draw = (time) => {
    if (!this.running || document.hidden || reducedMotion.matches) {
      this.frame = null;
      return;
    }
    const delta = Math.min((time - (this.lastTime || time)) / 1000, 0.04);
    this.lastTime = time;
    this.context.clearRect(0, 0, this.width, this.height);
    const seconds = time / 1000;
    const breeze = Math.sin(seconds * 0.18) * 5;

    this.flakes.forEach((flake, index) => {
      flake.y += flake.speed * delta;
      flake.x += (flake.drift + breeze + Math.sin(seconds * flake.frequency + flake.phase) * 7) * delta;
      if (flake.y > this.height + 8 || flake.x > this.width + 12 || flake.x < -12) {
        this.flakes[index] = this.createFlake();
        return;
      }
      this.context.globalAlpha = flake.opacity;
      const diameter = flake.radius * 4;
      this.context.drawImage(this.sprite, flake.x - diameter / 2, flake.y - diameter / 2, diameter, diameter);
    });
    this.context.globalAlpha = 1;
    this.frame = requestAnimationFrame(this.draw);
  };

  start() {
    this.running = true;
    if (reducedMotion.matches) {
      this.context.clearRect(0, 0, this.width, this.height);
      return;
    }
    this.resume();
  }

  resume() {
    if (!this.frame && !document.hidden && !reducedMotion.matches) {
      this.lastTime = 0;
      this.frame = requestAnimationFrame(this.draw);
    }
  }

  pause() {
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = null;
  }

  stop() {
    this.running = false;
    this.pause();
    this.context.clearRect(0, 0, this.width, this.height);
  }
}

class WillowSway {
  constructor(canvas) {
    this.canvas = canvas;
    this.running = false;
    this.ready = false;
    this.frame = null;
    this.image = new Image();
    this.image.src = "./assets/liulang-original.jpg";
    this.image.addEventListener("load", () => {
      this.setup();
      if (this.running) this.resume();
    });
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this.pause();
      else if (this.running) this.resume();
    });
  }

  setup() {
    const gl = this.canvas.getContext("webgl", { alpha: false, antialias: false });
    if (!gl) return;
    this.gl = gl;
    const vertexSource = `
      attribute vec2 a_position;
      varying vec2 v_uv;
      void main() {
        v_uv = a_position * 0.5 + 0.5;
        v_uv.y = 1.0 - v_uv.y;
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `;
    const fragmentSource = `
      precision mediump float;
      varying vec2 v_uv;
      uniform sampler2D u_image;
      uniform float u_time;
      void main() {
        vec3 source = texture2D(u_image, v_uv).rgb;
        float luma = dot(source, vec3(0.299, 0.587, 0.114));
        float dark = 1.0 - smoothstep(0.28, 0.72, luma);
        float green = smoothstep(0.015, 0.16, source.g - source.b)
          * smoothstep(-0.06, 0.08, source.g - source.r);
        float foreground = clamp(max(dark * 0.75, green), 0.0, 1.0);
        float lower = smoothstep(0.05, 0.95, v_uv.y);
        float anchor = smoothstep(0.02, 0.28, v_uv.y);
        float wave = sin(u_time * 0.85 + v_uv.y * 4.2 + v_uv.x * 2.4)
          + 0.35 * sin(u_time * 1.37 + v_uv.y * 7.5 - v_uv.x * 3.0);
        float sway = wave * (0.0012 + 0.0022 * lower) * foreground * anchor;
        vec3 color = texture2D(u_image, vec2(v_uv.x + sway, v_uv.y)).rgb;
        gl_FragColor = vec4(color, 1.0);
      }
    `;
    try {
      const program = gl.createProgram();
      const vertexShader = this.compileShader(gl.VERTEX_SHADER, vertexSource);
      const fragmentShader = this.compileShader(gl.FRAGMENT_SHADER, fragmentSource);
      gl.attachShader(program, vertexShader);
      gl.attachShader(program, fragmentShader);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("WebGL link failed");
      gl.useProgram(program);
      this.program = program;
      this.timeLocation = gl.getUniformLocation(program, "u_time");

      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(program, "a_position");
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, this.image);
      gl.uniform1i(gl.getUniformLocation(program, "u_image"), 0);
      this.ready = true;
      this.resize();
    } catch {
      this.ready = false;
    }
  }

  compileShader(type, source) {
    const shader = this.gl.createShader(type);
    this.gl.shaderSource(shader, source);
    this.gl.compileShader(shader);
    if (!this.gl.getShaderParameter(shader, this.gl.COMPILE_STATUS)) throw new Error("WebGL shader failed");
    return shader;
  }

  resize() {
    if (!this.gl) return;
    const bounds = this.canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    this.canvas.width = Math.max(1, Math.round(bounds.width * ratio));
    this.canvas.height = Math.max(1, Math.round(bounds.height * ratio));
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  draw = (time) => {
    if (!this.running || document.hidden || reducedMotion.matches) {
      this.frame = null;
      return;
    }
    this.gl.useProgram(this.program);
    this.gl.uniform1f(this.timeLocation, time / 1000);
    this.gl.drawArrays(this.gl.TRIANGLES, 0, 6);
    this.canvas.classList.add("is-ready");
    this.frame = requestAnimationFrame(this.draw);
  };

  start() {
    if (reducedMotion.matches) return;
    this.running = true;
    this.resume();
  }

  resume() {
    if (this.ready && !this.frame && !document.hidden && !reducedMotion.matches) {
      this.frame = requestAnimationFrame(this.draw);
    }
  }

  pause() {
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = null;
  }

  stop() {
    this.running = false;
    this.pause();
    this.canvas.classList.remove("is-ready");
  }
}

preparePoems();
const snow = new Snowfall(document.querySelector("#snowCanvas"));
const willowSway = new WillowSway(document.querySelector("#willowCanvas"));
showScene(0, false);
