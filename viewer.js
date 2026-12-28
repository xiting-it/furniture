(() => {
  'use strict';

  // Sky, bounce, key and rim are kept separate so the weaving stays readable in shade.
  const studios = {
    cloud: { horizon: 0xf4f5f6, sky: 0xf6f9ff, bounce: 0xdcd5cc, ambient: 2.32,
      key: 0xffffff, power: 1.15, from: [-3, 6, 2], softness: 6, rim: 0.42 },
    sun: { horizon: 0xfbf9f4, sky: 0xe3edff, bounce: 0xf0e4d5, ambient: 1.52,
      key: 0xffefd6, power: 3.25, from: [-4, 5, 3], softness: 1.35, rim: 0.48 },
    dim: { horizon: 0x2e3b50, sky: 0x9eb9e9, bounce: 0x576580, ambient: 0.61,
      key: 0xabc6ff, power: 0.77, from: [-3, 3, 4], softness: 3.5, rim: 0.68 },
    lamp: { horizon: 0x292834, sky: 0xb1beda, bounce: 0x938279, ambient: 0.39,
      key: 0xffd19a, power: 0, from: [-3, 4, 1], softness: 3, rim: 0.36 }
  };

  function standingLamp(T) {
    const lamp = new T.Group();
    const bronze = new T.MeshStandardMaterial({color: 0x594535, metalness: 0.42, roughness: 0.5});
    const stone = new T.MeshStandardMaterial({color: 0xb7ac9c, roughness: 0.92});
    function cylinder(r1, r2, length, y, material) {
      const piece = new T.Mesh(new T.CylinderGeometry(r1, r2, length, 48), material);
      piece.position.y = y;
      lamp.add(piece);
    }
    cylinder(0.146, 0.155, 0.044, 0.022, stone);
    cylinder(0.022, 0.033, 0.024, 0.056, bronze);
    cylinder(0.009, 0.011, 1.14, 0.61, bronze);
    cylinder(0.044, 0.022, 0.044, 1.143, bronze);

    // Fine pleats follow a flattened oval shade, with warmer light near the rims.
    const profile = [];
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48 - 0.5) * 2.88;
      profile.push(new T.Vector2(0.203 * Math.cos(a) + (i % 2) * 0.0024, 0.139 * Math.sin(a)));
    }
    const paper = new T.LatheGeometry(profile, 64);
    const color = new T.Color();
    const colors = [];
    for (let i = 0; i < paper.attributes.position.count; i++) {
      const t = Math.abs(paper.attributes.position.getY(i)) / 0.139;
      color.setRGB(1, 0.92 - 0.41 * t * t, 0.69 - 0.47 * t * t);
      if (i % profile.length % 2) color.multiplyScalar(0.9);
      colors.push(color.r, color.g, color.b);
    }
    paper.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    const shade = new T.Mesh(paper, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
    shade.position.y = 1.3;
    lamp.add(shade);
    cylinder(0.028, 0.028, 0.006, 1.438, bronze);
    return lamp;
  }

  function disposeObject(root) {
    const resources = new Set();
    root.traverse(part => {
      if (!part.isMesh && !part.isLine) return;
      resources.add(part.geometry);
      if (part.isInstancedMesh) resources.add(part);
      for (const material of [].concat(part.material)) {
        resources.add(material);
        for (const property of Object.values(material)) {
          if (property?.isTexture) resources.add(property);
        }
      }
    });
    resources.forEach(resource => resource.dispose());
  }

  window.createPreview = function createPreview(canvas, initialState) {
    const T = window.THREE;
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    const scene = new T.Scene();
    scene.background = new T.Color();
    scene.fog = new T.Fog(0xffffff, 5, 15);
    const camera = new T.PerspectiveCamera(31, 1, 0.025, 150);
    const floor = new T.Mesh(new T.PlaneGeometry(240, 240),
      new T.MeshStandardMaterial({ color: 0xf3f2ef, roughness: 1 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    const pivot = new T.Group();
    const lamp = standingLamp(T);
    const sky = new T.HemisphereLight();
    const rim = new T.DirectionalLight(0xe2eaff);
    rim.position.set(3, 2, -4);
    const key = new T.DirectionalLight();
    const spot = new T.SpotLight(0xffc286, 1, 0, 1.19, 0.78, 1.25);
    const pixels = Math.min(renderer.capabilities.maxTextureSize, matchMedia('(pointer: coarse)').matches ? 1024 : 2048);
    for (const light of [key, spot]) {
      light.castShadow = true;
      light.shadow.mapSize.set(pixels, pixels);
      light.shadow.bias = -0.00016;
      light.shadow.camera.near = 0.05;
    }
    spot.shadow.radius = 3;
    scene.add(floor, pivot, lamp, sky, key, key.target, rim, spot, spot.target);
    let model, modelId, width, height, depth, radius;
    let suite, yaw, elevation, zoom, frame = 0;

    function setView() {
      yaw = suite ? -0.19 : -0.53;
      elevation = suite ? 0.43 : 0.28;
      zoom = 1;
    }

    function setModel(state) {
      const next = window.createFurniture(state.series, state.paletteIndex, state.suite);
      const bounds = new T.Box3().setFromObject(next);
      const center = bounds.getCenter(new T.Vector3());
      const size = bounds.getSize(new T.Vector3());
      next.position.sub(new T.Vector3(center.x, bounds.min.y, center.z));
      next.traverse(mesh => {
        if (mesh.isMesh) mesh.castShadow = mesh.receiveShadow = true;
      });
      if (model) {
        pivot.remove(model);
        disposeObject(model);
      }
      model = next;
      pivot.add(model);
      suite = state.suite;
      width = size.x;
      height = size.y;
      depth = size.z;
      radius = Math.hypot(width, depth) / 2;
      const span = radius + height * 0.76;
      Object.assign(key.shadow.camera, {left: -span, right: span, bottom: -span, top: span, far: 12 * span});
      key.shadow.camera.updateProjectionMatrix();
      key.shadow.normalBias = 0.001 * span;
      lamp.position.set(-radius - 0.25, 0, depth * 0.06);
      spot.position.copy(lamp.position);
      spot.position.y = 1.26;
      spot.target.position.set(0, 0.22 * height, 0);
      spot.distance = 5 + width * 2;
      spot.intensity = 4.6 * Math.pow(spot.position.distanceTo(spot.target.position), spot.decay);
      spot.shadow.normalBias = 0.0013 * span;
    }

    function update(state) {
      const id = [state.series, state.paletteIndex, state.suite].join('/');
      if (id !== modelId) {
        setModel(state);
        if (!modelId) setView();
        modelId = id;
      }
      const light = studios[state.light];
      scene.background.set(light.horizon);
      scene.fog.color.copy(scene.background);
      sky.color.set(light.sky);
      sky.groundColor.set(light.bounce);
      sky.intensity = light.ambient;
      rim.intensity = light.rim;
      key.position.fromArray(light.from).normalize().multiplyScalar(4 * (radius + height));
      key.target.position.y = height * 0.44;
      key.color.set(light.key);
      key.intensity = light.power;
      key.shadow.radius = light.softness;
      lamp.visible = spot.visible = state.light === 'lamp';
      key.visible = !lamp.visible;
      renderer.shadowMap.needsUpdate = true;
      requestDraw();
    }

    // Fit the rotated corners in perspective, including the lamp only when lit.
    function draw() {
      frame = 0;
      if (!canvas.clientWidth || !canvas.clientHeight) return;
      pivot.rotation.y = yaw;
      const s = Math.sin(yaw), c = Math.cos(yaw);
      const sin = Math.sin(elevation), cos = Math.cos(elevation);
      const right = (width * Math.abs(c) + depth * Math.abs(s)) * 0.5;
      const cx = lamp.visible ? (lamp.position.x - 0.21 + right) / 2 : 0;
      const cy = (lamp.visible ? Math.max(1.45, height) : height) * 0.49;
      const tangent = Math.tan(T.MathUtils.degToRad(camera.fov / 2)) * 0.85;
      let distance = 0;
      function fit(x, y, z) {
        const dy = y - cy;
        const edge = Math.max(Math.abs(x - cx) / camera.aspect, Math.abs(dy * cos - z * sin));
        distance = Math.max(distance, dy * sin + z * cos + edge / tangent);
      }
      for (const x of [-width / 2, width / 2]) {
        for (const z of [-depth / 2, depth / 2]) {
          for (const y of [0, height]) fit(x * c + z * s, y, z * c - x * s);
        }
      }
      if (lamp.visible) {
        for (const y of [0, 1.45]) fit(lamp.position.x - 0.21, y, lamp.position.z + 0.21);
      }
      camera.position.set(cx, cy + distance * sin, distance * cos);
      camera.lookAt(cx, cy, 0);
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
      scene.fog.near = distance + radius + cy;
      scene.fog.far = scene.fog.near + 3.5 * (radius + cy);
      renderer.render(scene, camera);
    }

    function requestDraw() {
      if (!frame) frame = requestAnimationFrame(draw);
    }

    function resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2, 2400 / Math.max(w, h)));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      requestDraw();
    }

    function adjust(dx, dy, factor) {
      yaw += dx;
      elevation = T.MathUtils.clamp(elevation + dy, 0.09, 1.28);
      zoom = T.MathUtils.clamp(zoom * factor, 0.54, 3.6);
      if (dx) renderer.shadowMap.needsUpdate = true;
      requestDraw();
    }

    function reset() {
      setView();
      renderer.shadowMap.needsUpdate = true;
      requestDraw();
    }

    const events = new AbortController();
    const on = (type, handler) => canvas.addEventListener(type, handler, { signal: events.signal });
    const pointers = new Map();
    function spread() {
      const [a, b] = pointers.values();
      return Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
    }
    canvas.style.touchAction = 'none';
    canvas.style.cursor = 'grab';
    canvas.tabIndex = 0;
    on('pointerdown', event => {
      if (event.button !== 0) return;
      canvas.focus({ preventScroll: true });
      canvas.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, event);
      canvas.style.cursor = 'grabbing';
    });
    on('pointermove', event => {
      const prev = pointers.get(event.pointerId);
      if (!prev) return;
      const distance = pointers.size === 2 ? spread() : 0;
      pointers.set(event.pointerId, event);
      if (pointers.size === 2) adjust(0, 0, spread() / distance);
      if (pointers.size === 1) {
        const sensitivity = 4 / Math.min(canvas.clientWidth, canvas.clientHeight);
        adjust((event.clientX - prev.clientX) * sensitivity, (event.clientY - prev.clientY) * sensitivity * 0.58, 1);
      }
    });
    function release(event) {
      pointers.delete(event.pointerId);
      if (!pointers.size) canvas.style.cursor = 'grab';
    }
    on('pointerup', release);
    on('pointercancel', release);
    on('lostpointercapture', release);
    on('wheel', event => {
      event.preventDefault();
      const step = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1;
      adjust(0, 0, Math.exp(-event.deltaY * step * 0.0013));
    });
    on('keydown', event => {
      switch (event.key) {
        case 'ArrowLeft': adjust(-0.16, 0, 1); break;
        case 'ArrowRight': adjust(0.16, 0, 1); break;
        case 'ArrowUp': adjust(0, 0.09, 1); break;
        case 'ArrowDown': adjust(0, -0.09, 1); break;
        case '+': case '=': adjust(0, 0, 1.14); break;
        case '-': case '_': adjust(0, 0, 1 / 1.14); break;
        case 'Home': reset(); break;
        default: return;
      }
      event.stopPropagation();
      event.preventDefault();
    });
    on('webglcontextrestored', () => {
      renderer.shadowMap.needsUpdate = true;
      requestDraw();
    });
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    function destroy() {
      events.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      disposeObject(scene);
      key.shadow.dispose();
      spot.shadow.dispose();
      renderer.dispose();
    }

    try {
      update(initialState);
      resize();
      cancelAnimationFrame(frame);
      draw();
    } catch (error) {
      destroy();
      throw error;
    }
    return {update, reset, destroy};
  };
})();
