// Dimensions in metres. +Y is up, +Z faces the visitor.
(() => {
  const T = window.THREE;
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
  const { sin, cos, sqrt, abs, PI } = Math;
  const mix = (a, b, t) => a + (b - a) * t;
  const samples = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i));
  const signedPow = (x, p) => Math.sign(x) * abs(x) ** p;
  const palettes = {
    fold: [
      ['#93484d', '#f0e1d1', '#702f36'],
      ['#6e7454', '#e6dcc2', '#51573b'],
      ['#4c6777', '#d2e0e6', '#344d5e']
    ],
    cove: [
      ['#c8b9a4', '#948370', '#f3eee4'],
      ['#414a39', '#89896c', '#eee6dc'],
      ['#334852', '#647b89', '#dde6e8']
    ]
  };

  // All surface patterns are drawn locally. The chevron follows the UVs of the
  // curved backrest, so its centre fold stays aligned with the dip in the rail.
  function texture(width, height, paint) {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    paint(c.getContext('2d'), width, height);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 4;
    return map;
  }

  function timber() {
    return texture(768, 256, (ctx, w, h) => {
      ctx.fillStyle = '#fffaf4';
      ctx.fillRect(0, 0, w, h);
      for (let j = -10; j < h + 10; j++) {
        const k = (j + h) % h;
        ctx.beginPath();
        for (let i = 0; i <= w; i += 4) {
          const a = 2 * PI * i / w;
          const y = j + 3 * sin(a + k * .049) + 1.6 * sin(2 * a + k * .098) +
            .44 * sin(a * 6 + k * .36) + .22 * cos(a * 24 + k * 2.8);
          ctx.lineTo(i, y);
        }
        ctx.lineWidth = .45 + .85 * cos(k * 13) ** 2;
        ctx.strokeStyle = 'rgba(120,68,25,' + (.05 + .23 * cos(k * 9.13) ** 8) + ')';
        ctx.stroke();
      }
    });
  }

  function weave(base, contrast, cols, rows) {
    const cw = contrast ? 12 : 14, ch = contrast ? 9 : 14;
    return texture(cw * cols, ch * rows, (ctx, w, h) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(25,15,10,.48)';
      ctx.fillRect(0, 0, w, h);
      const gradient = ctx.createLinearGradient(0, 0, 0, ch);
      gradient.addColorStop(0, 'rgba(12,9,5,.27)');
      gradient.addColorStop(.24, 'rgba(255,254,247,.16)');
      gradient.addColorStop(.52, 'rgba(255,255,255,.06)');
      gradient.addColorStop(1, 'rgba(15,9,2,.24)');
      for (let j = 0; j < rows; j++) {
        for (let i = -1; i < cols; i++) {
          const offset = contrast ? (j % 2) * .5 : 0;
          const phase = j + Math.round(abs(i + .5 + offset - cols / 2) * 1.5);
          ctx.save();
          ctx.translate((i + offset) * cw, j * ch);
          if (!contrast && (i + j) % 2) {
            ctx.translate(cw, 0);
            ctx.rotate(PI / 2);
          }
          ctx.fillStyle = contrast && phase % 4 < 2 ? contrast : base;
          ctx.beginPath();
          ctx.moveTo(.8, .4);
          ctx.lineTo(cw - 1.2, .4);
          ctx.quadraticCurveTo(cw + .7, ch / 2, cw - .5, ch);
          ctx.lineTo(.6, ch);
          ctx.quadraticCurveTo(-.6, ch / 2, .8, .4);
          ctx.fill();
          ctx.fillStyle = gradient;
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.13)';
          ctx.fillRect(1, ch / 2, cw - 2, .8);
          ctx.restore();
        }
      }
    });
  }

  function linen() {
    return texture(128, 128, (ctx, w, h) => {
      const pixels = ctx.createImageData(w, h);
      let seed = 3379;
      for (let i = 0; i < pixels.data.length; i += 4) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const fiber = 243 + (seed >>> 28) * .8;
        pixels.data.set([fiber, fiber, fiber, 255], i);
      }
      ctx.putImageData(pixels, 0, 0);
    });
  }

  function materials(fold, colors, suite) {
    const [a, b, c] = colors;
    const finish = (color, roughness, map = null) => new T.MeshStandardMaterial({
      color, roughness, map, side: T.DoubleSide
    });
    const m = { wood: finish(fold ? '#ebc69a' : '#dcb17e', .56, timber()) };
    if (suite || !fold) m.linen = finish(fold ? '#efe5d6' : c, .93, linen());
    if (fold) {
      m.back = finish('#ffffff', .85, weave(a, b, 96, suite ? 44 : 48));
      m.binding = finish(c, .87);
      if (!suite) m.seat = finish('#ffffff', .84, weave(a, null, 12, 12));
      m.peg = finish('#b6895e', .62);
    } else {
      m.metal = finish(a, .57);
      m.foot = finish('#32352e', .9);
      m.rope = finish(b, .92, weave('#fffef8', null, 10, 10));
      m.wrapped = finish(b, .88, texture(128, 64, (ctx, w, h) => {
        for (let i = 0; i < w; i++) {
          const value = 253 - 68 * cos(i * PI / 16) ** 10 - 7 * sin(i * PI / 4);
          ctx.fillStyle = 'rgb(' + [value, value, value].join(',') + ')';
          ctx.fillRect(i, 0, 1, h);
        }
      }));
    }
    return m;
  }

  function fillet(corners, radii, steps) {
    const line = [];
    corners.forEach((p, i) => {
      const prev = corners[(i + corners.length - 1) % corners.length];
      const next = corners[(i + 1) % corners.length];
      const r = radii[i];
      const a = p.clone().lerp(prev, r / p.distanceTo(prev));
      const b = p.clone().lerp(next, r / p.distanceTo(next));
      line.push(...new T.QuadraticBezierCurve3(a, p, b).getPoints(steps));
    });
    return [...line, line[0]];
  }

  // Each finish is one indexed mesh, including every strand and every item in a set.
  function workshop(m) {
    const batches = new Map();
    let pose = new T.Matrix4();
    function place(x, z, angle) {
      pose.makeRotationY(angle).setPosition(x, 0, z);
    }
    function surface(mat, nu, nv, sample, closeU = false, closeV = false) {
      if (!batches.has(mat)) batches.set(mat, { xyz: [], uv: [], faces: [], seams: [] });
      const { xyz, uv, faces, seams } = batches.get(mat);
      const start = xyz.length / 3, stride = nu + 1;
      for (let j = 0; j <= nv; j++) {
        for (let i = 0; i <= nu; i++) {
          const [p, u, v] = sample(i, j);
          p.applyMatrix4(pose);
          xyz.push(p.x, p.y, p.z);
          uv.push(u, v);
          const a = start + j * stride + i;
          if (i < nu && j < nv) faces.push(a, a + 1, a + stride, a + stride, a + 1, a + stride + 1);
          if (closeU && i === nu) seams.push([a - nu, a]);
          if (closeV && j === nv) seams.push([a - nv * stride, a]);
        }
      }
    }
    function finish() {
      const group = new T.Group();
      for (const [mat, data] of batches) {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(data.xyz, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(data.uv, 2));
        g.setIndex(data.faces);
        g.computeVertexNormals();
        const normal = g.getAttribute('normal');
        const a = new T.Vector3(), b = new T.Vector3();
        for (const [i, j] of data.seams) {
          a.fromBufferAttribute(normal, i).add(b.fromBufferAttribute(normal, j)).normalize();
          normal.setXYZ(i, a.x, a.y, a.z);
          normal.setXYZ(j, a.x, a.y, a.z);
        }
        const mesh = new T.Mesh(g, mat);
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.name = Object.keys(m).find(key => m[key] === mat);
        group.add(mesh);
      }
      return group;
    }

    // The reference axis keeps the flat faces of bent profiles in their proper plane.
    function sweep(mat, path, axis, radius, other = radius, sides = 12, power = 1) {
      const last = path.length - 1, loop = path[0].distanceToSquared(path[last]) < 1e-12;
      let distance = 0;
      const frames = path.map((p, j) => {
        const before = j === 0 ? (loop ? path[last - 1] : p) : path[j - 1];
        const after = j === last ? (loop ? path[1] : p) : path[j + 1];
        const tangent = after.clone().sub(p).normalize().add(p.clone().sub(before).normalize()).normalize();
        const up = axis.clone().addScaledVector(tangent, -axis.dot(tangent)).normalize();
        const across = tangent.clone().cross(up);
        if (j) distance += p.distanceTo(path[j - 1]);
        return { up, across, distance };
      });
      const repeat = mat === m.wood ? .62 : mat === m.wrapped ? .032 : .023;
      const circum = mat === m.wood ? 1 : Math.max(1, Math.round(PI * (radius + other) / repeat));
      surface(mat, sides, last, (i, j) => {
        const t = 2 * PI * i / sides, frame = frames[j];
        const pt = path[j].clone()
          .addScaledVector(frame.up, radius * signedPow(cos(t), power))
          .addScaledVector(frame.across, other * signedPow(sin(t), power));
        return [pt, frame.distance / repeat, i / sides * circum];
      }, true, loop);
    }

    function outline(w, d, r, y, steps = 6) {
      const pts = [];
      for (let q = 0; q < 4; q++) {
        const x = (q === 0 || q === 3 ? 1 : -1) * (w / 2 - r);
        const z = (q < 2 ? -1 : 1) * (d / 2 - r);
        for (let k = 0; k <= steps; k++) {
          const angle = (q + k / steps) * PI / 2;
          pts.push(V(x + r * cos(angle), y, z - r * sin(angle)));
        }
      }
      return [...pts, pts[0].clone()];
    }

    // Softly rolled cushion edges, domed faces, and a continuous piped seam.
    function block(mat, center, w, h, d, corner, bevel, options = {}) {
      const { pitch = 0, seam = false, crown = 0, alongZ = false } = options;
      const lift = p => p.applyAxisAngle(X, pitch).add(center);
      const profile = [
        [0, -.5, 0], [bevel, -.5, 1], [.32 * bevel, -.5 + .22 * bevel / h, 1],
        [0, -.5 + bevel / h, 1], [0, .5 - bevel / h, 1],
        [.32 * bevel, .5 - .22 * bevel / h, 1], [bevel, .5, 1],
        [bevel, .5 + crown * .72 / h, .67], [bevel, .5 + crown / h, 0]
      ];
      const rings = profile.map(([inset, v, scale]) =>
        outline(w - inset * 2, d - inset * 2, corner - inset, v * h).map(p => {
          p.x *= scale;
          p.z *= scale;
          return p;
        })
      );
      surface(mat, rings[0].length - 1, rings.length - 1, (i, j) => {
        const p = rings[j][i], { x, y, z } = p;
        const u = alongZ ? z : x, v = alongZ ? x : z;
        if (mat === m.wood) return [lift(p.clone()), u / .58, (v + y) / .16];
        const tile = mat === m.seat ? .096 : .031;
        return [lift(p.clone()), (x + y * .2) / tile, (z + y * .92) / tile];
      }, true);
      if (seam) {
        const path = outline(w + .001, d + .001, corner, .14 * h).map(lift);
        sweep(mat, path, Y, .0016, .0016, 6);
      }
    }

    function cushion(x, w, fold) {
      block(m.linen, V(x, .327, 0), w - .008, .127, .671, .065, .028, { seam: true, crown: .015 });
      const height = fold ? .244 : .139;
      block(m.linen, V(x, .387 + height / 2, -.226), w * (fold ? .973 : .764), height, .152,
        .065, .043, { pitch: -.195, seam: true, crown: .009 });
    }

    return { place, surface, finish, sweep, outline, block, cushion };
  }

  function foldChair(shop, m, lounge, bays) {
    const { sweep, surface, block, cushion } = shop;
    const bay = lounge ? .696 : .453;
    const half = bay * bays / 2;
    const xSide = half + (lounge ? .024 : .003);
    const yFrame = lounge ? .242 : .392;
    const depth = lounge ? .305 : .200;
    const frameR = lounge ? .027 : .021;
    const armH = lounge ? .548 : .431;
    const rear = lounge ? -.287 : -.174;
    for (const sign of [-1, 1]) {
      const x = sign * xSide;
      const loop = fillet([
        V(x, frameR, -depth - .087), V(x, frameR, depth + .055),
        V(x, armH, depth), V(x, armH, rear)
      ], [.088, .083, .063, .04], 9);
      sweep(m.wood, loop, X, frameR, frameR, 16, .65);
      if (lounge) {
        sweep(m.wood, [V(x, yFrame, -depth - .045), V(x, yFrame, depth + .031)], X, .022, .022, 12, .58);
      }
    }
    for (const z of [-depth + .018, depth - .018]) {
      const span = xSide + (lounge ? .007 : -.005);
      sweep(m.wood, [V(-span, yFrame, z), V(span, yFrame, z)], Y, .020, .022, 16, .59);
    }
    for (let j = 1; j < 6; j++) {
      const z = depth * (j / 3 - 1);
      sweep(m.wood, [V(-xSide, yFrame + .011, z), V(xSide, yFrame + .011, z)], Y, .009, .021, 8, .46);
    }
    if (bays === 3) {
      for (const z of [-.255, .255]) {
        block(m.wood, V(0, yFrame / 2, z), .048, yFrame, .052, .012, .006);
      }
    }
    if (!lounge) {
      block(m.seat, V(0, .431, .011), .427, .045, .431, .031, .019, { crown: .002 });
    }

    // The same UV surface sets the frame path, bound edge and woven infill.
    for (let k = 0; k < bays; k++) {
      const center = (k - (bays - 1) / 2) * bay;
      const first = k === 0, last = k === bays - 1;
      if (lounge) cushion(center, bay, true);
      const wing = (s, t) => {
        const outer = s < 0 ? first : last;
        const corner = Math.max(0, (t - .78) / .22);
        const rounding = .04 * (1 - sqrt(Math.max(0, 1 - corner ** 2)));
        const flare = lounge ? .032 * t : .056 * t;
        const x = center + s * (bay / 2 + (outer ? flare - rounding : 0));
        const bottom = lounge ? .383 : .604 - .027 * s * s;
        const top = (lounge ? .684 : .759) + (lounge ? .038 : .046) * (sqrt(s * s + .007) - .084);
        const z = lounge
          ? -.342 - .036 * t + (outer ? .059 : .013) * s * s
          : -.249 - .04 * t + (.075 + .017 * t) * s * s;
        return V(x, mix(bottom, top, t), z);
      };
      const nx = 40, ny = 24;
      surface(m.back, nx, ny, (i, j) => [wing(i / nx * 2 - 1, j / ny), i / nx, j / ny]);
      const header = samples(nx, t => wing(t * 2 - 1, 1));
      const lower = samples(nx, t => wing(t * 2 - 1, 0));
      sweep(m.binding, lower, Z, .0053, .0053, 10);
      for (const s of [-1, 1]) {
        const outside = s === -1 ? first : last;
        if (!outside) {
          if (s === 1) sweep(m.wood, [V(center + bay / 2, .251, -.319), wing(s, 0), wing(s, 1)], Z, .012, .012, 12);
          continue;
        }
        const rail = samples(ny, t => wing(s, t));
        const neck = new T.CatmullRomCurve3([
          V(s * xSide, lounge ? .279 : .421, lounge ? -.333 : rear),
          V(s * xSide, lounge ? .331 : .497, lounge ? -.302 : -.177),
          rail[0], rail[1]
        ]).getPoints(14);
        const side = [...neck.slice(0, -1), ...rail.slice(1, -1)];
        if (s < 0) header.unshift(...side);
        else header.push(...side.reverse());
        const x = s * xSide;
        block(m.peg, V(x, armH + frameR + .0002, rear + .049), .012, .0018, .012, .006, .0008);
      }
      sweep(m.wood, header, Z, lounge ? .020 : .019, lounge ? .014 : .012, 16, .79);
    }
  }

  function coveChair(shop, m, lounge, bays) {
    const { sweep, block, cushion } = shop;
    const bay = lounge ? .712 : .512;
    const half = bays * bay / 2;
    const ySeat = lounge ? .243 : .394;
    const height = lounge ? .577 : .64;
    const front = lounge ? .304 : .215, rear = lounge ? -.226 : -.174;
    const post = lounge ? .020 : .015;
    const beam = lounge ? .018 : .013;
    function leg(top, base) {
      sweep(m.metal, [base, top], X, post, post, 14);
      block(m.foot, V(base.x, .005, base.z), post * 2, .010, post * 2, post, .003);
    }
    for (const sign of [-1, 1]) {
      const x = half * sign;
      const r = V(x, height - .022, rear), f = V(x, height - .022, front);
      leg(r, V(x + .026 * sign, .007, rear - .089));
      leg(f, V(x + .026 * sign, .007, front + .056));
      sweep(m.metal, [r, f], Y, .010, .014, 12, .68);
      block(m.wood, V(x, height - .008, (rear + front) / 2), lounge ? .055 : .042, .017, front - rear + .034,
        lounge ? .026 : .021, .007, { alongZ: true });
      const offset = x + sign * .013;
      sweep(m.metal, [V(offset, ySeat, rear - .036), V(offset, ySeat, front + .025)], Y, beam, beam);
    }
    for (const z of [rear - .038, front + .022]) {
      sweep(m.metal, [V(-half - .011, ySeat, z), V(half + .011, ySeat, z)], Y, beam, beam);
    }
    // The recessed deck meets the cushion underside and rests on two bearers per bay.
    block(m.metal, V(0, ySeat + (lounge ? .012 : .006), .004),
      half * 2 + .012, lounge ? .021 : .015, lounge ? .654 : .46, .031, .005);
    for (let j = 0; j < bays * 2; j++) {
      const x = -half + (j + .5) * bay / 2;
      sweep(m.metal, [V(x, ySeat - .005, rear - .038), V(x, ySeat - .005, front + .022)], Y, .008, .014, 8, .58);
    }
    if (bays === 3) {
      for (const z of [rear - .038, front + .022]) leg(V(0, ySeat, z), V(0, .007, z));
    }
    if (!lounge) {
      block(m.linen, V(0, .428, .001), .488, .045, .473, .072, .017, { seam: true, crown: .0095 });
    }

    for (let k = 0; k < bays; k++) {
      const x = (k - (bays - 1) / 2) * bay;
      if (lounge) cushion(x, bay, false);
      const single = bays === 1;
      const edge = s => s < 0 ? k === 0 : k === bays - 1;
      const bow = (s, top) => {
        const r = edge(s);
        const t = top ? s : s * (.748 + .252 * s * s);
        const spread = r ? sin(t * PI / 2) : t;
        const curve = r ? cos(t * PI / 2) : 1 - .095 * t * t;
        const y0 = lounge ? .404 : .516;
        const y1 = lounge ? .797 : .856;
        const y = top
          ? r ? height - .015 + (y1 - height + .015) * curve ** .88 : y1 - .046 * s * s
          : y0 - .012 * s * s;
        const z = rear - (top ? (lounge ? .178 : .139) : (lounge ? .135 : .095)) * curve;
        return V(x + spread * bay / 2, y, z);
      };
      const arc = single ? 50 : 36;
      sweep(m.wrapped, samples(arc, t => bow(2 * t - 1, true)), Z, lounge ? .022 : .016, lounge ? .022 : .016, 16);
      sweep(m.wrapped, samples(arc, t => bow(2 * t - 1, false)), Y, lounge ? .016 : .012, lounge ? .016 : .012, 12);
      if (k < bays - 1) {
        const low = bow(1, false), high = bow(1, true);
        sweep(m.metal, [V(low.x, ySeat, rear - .038), low, high], X, .018, .018);
      }
      const groups = single ? 15 : 13;
      const extent = single ? .89 : .918;
      const interval = 2 * extent / (groups - 1);
      const gauge = lounge ? .00335 : .00255;
      for (let i = 0; i < groups; i++) {
        const s = i * interval - extent;
        for (const j of [-1, 0, 1]) {
          const strand = s + j * .016;
          sweep(m.rope, [bow(strand, false), bow(strand, true)], Z, gauge, gauge, 7);
        }
      }
      // Four independent cords weave over and under adjacent fan bundles.
      for (let row = 0; row < 4; row++) {
        const belt = samples(groups * 6, t => {
          const s = 2 * t - 1, low = bow(s, false), high = bow(s, true);
          const h = (lounge ? .569 : .585) + (row - 1.5) * gauge * 2.12 - .019 * s * s;
          const point = low.lerp(high, (h - low.y) / (high.y - low.y));
          const phase = PI * ((s + extent) / interval + row);
          const depth = gauge * 1.82 * Math.tanh(3 * cos(phase));
          point.z += depth * cos(s * 1.23);
          point.x -= depth * sin(s * 1.23);
          return point;
        });
        sweep(m.rope, belt, Y, gauge, gauge, 6);
      }
    }
  }

  function coffeeTable(shop, m, fold) {
    const { sweep, outline, surface, block } = shop;
    const y = .313;
    const rim = fold ? outline(1.242, .68, .218, y, 14)
      : samples(88, t => V(.62 * cos(t * 2 * PI), y, .34 * sin(t * 2 * PI)));
    sweep(m.wood, rim, Y, .017, .021, 16, .63);
    const count = fold ? 19 : 9;
    const step = (fold ? 1.21 : .646) / count;
    for (let i = 0; i < count; i++) {
      const p = step * (i - (count - 1) / 2);
      surface(m.wood, 16, 1, (a, b) => {
        const angle = a * PI / 8;
        const q = p + (step / 2 - .0023) * signedPow(cos(angle), .34);
        const h = .0145 * signedPow(sin(angle), .34);
        const length = fold
          ? .122 + sqrt(Math.max(0, .202 ** 2 - Math.max(0, abs(q) - .403) ** 2))
          : .605 * sqrt(1 - (q / .324) ** 2);
        const l = (2 * b - 1) * length;
        return [fold ? V(q, y + h, l) : V(l, y + h, q), l / .66, (q + h) / .17];
      }, true);
    }
    for (const s of [-1, 1]) {
      const x = .448 * s;
      if (fold) {
        const loop = fillet([
          V(x, .028, -.266), V(x, .028, .266),
          V(x, .274, .221), V(x, .274, -.221)
        ], [.078, .078, .059, .059], 8);
        sweep(m.wood, loop, X, .028, .028, 16, .61);
        sweep(m.wood, [V(-.453, .281, s * .146), V(.453, .281, s * .146)], Y, .018, .021, 12, .59);
      } else {
        sweep(m.metal, [V(x, .281, -.174), V(x, .281, .174)], Y, .017, .017);
        for (const side of [-1, 1]) {
          const foot = V(s * .493, .008, side * .208);
          sweep(m.metal, [foot, V(x, .286, side * .172)], X, .018, .018);
          block(m.foot, V(foot.x, .005, foot.z), .036, .010, .036, .018, .003);
        }
      }
    }
    if (!fold) sweep(m.metal, [V(0, .28, -.319), V(0, .28, .319)], Y, .017, .017);
  }

  function tide() {
    const m = {
      wood: new T.MeshStandardMaterial({ color: '#f2d8b8', map: timber(), roughness: .47, side: T.DoubleSide }),
      rope: new T.MeshStandardMaterial({ color: '#17425a', roughness: .72, side: T.DoubleSide }),
      column: new T.MeshStandardMaterial({ color: '#163246', roughness: .46, side: T.DoubleSide }),
      linen: new T.MeshStandardMaterial({ color: '#f4e6d6', map: linen(), roughness: .92, side: T.DoubleSide })
    };
    const shop = workshop(m);
    const { sweep, block, surface } = shop;
    const polar = (r, y, a) => V(r * sin(a), y, -r * cos(a));
    const ring = (r, y) => samples(96, t => polar(r, y, t * 2 * PI));
    sweep(m.wood, ring(.216, .016), Y, .016, .013, 16, .64);
    sweep(m.wood, ring(.210, .405), Y, .009, .014, 16, .71);
    block(m.wood, V(0, .403, 0), .409, .016, .409, .2045, .006);
    block(m.linen, V(0, .437, .006), .382, .055, .382, .191, .025, { crown: .012, seam: true });

    // Two opposing families of straight rulings surround the central pedestal.
    surface(m.column, 56, 24, (i, j) => {
      const u = i / 56, v = j / 24;
      const r = .036 + .023 * (2 * v - 1) ** 4;
      return [polar(r, .002 + v * .398, u * 2 * PI), u, v];
    }, true);
    for (let k = 0; k < 40; k++) {
      const a = k * 2 * PI / 40;
      for (const sign of [-1, 1]) {
        sweep(m.rope, [polar(.212, .02, a), polar(.209, .401, a + sign * 2.62)], X, .002, .002, 7);
      }
    }

    // A continuous wave climbs above both shoulders, flattening into broad arms.
    const crest = s => {
      const a = s * 2.21;
      return V(.315 * sin(a), .776 + .089 * sin(3.43 * s) ** 2 - .153 * abs(s) ** 3.6, -.267 * cos(a) - .011);
    };
    const beam = samples(156, t => {
      const s = 2 * t - 1;
      const p = crest(s);
      const tangent = crest(s + .001).sub(crest(s - .001)).normalize();
      const radial = Y.clone().cross(tangent).normalize();
      const up = tangent.clone().cross(radial);
      const end = Math.max(0, (abs(s) - .958) / .042);
      const cap = sqrt(Math.max(0, 1 - end ** 2));
      return { p, radial, up, width: (.018 + .017 * s ** 4) * cap, depth: (.018 - .003 * s ** 2) * cap };
    });
    surface(m.wood, 20, beam.length - 1, (i, j) => {
      const { p, radial, up, width, depth } = beam[j];
      const a = i * PI / 10;
      const pt = p.clone().addScaledVector(radial, width * signedPow(cos(a), .82))
        .addScaledVector(up, depth * signedPow(sin(a), .82));
      return [pt, j / 52, i / 20];
    }, true);
    for (const sign of [-1, 1]) {
      const join = new T.CubicBezierCurve3(
        polar(.209, .407, sign * 2.08), V(sign * .215, .451, .11),
        V(sign * .241, .575, .132), crest(sign * .959));
      sweep(m.wood, join.getPoints(20), Z, .008, .005, 12);
    }
    // The diamonds narrow at the two open ends to keep the seat accessible.
    for (let k = 0; k <= 56; k++) {
      const s = (k / 28 - 1) * .956;
      for (const side of [-1, 1]) {
        const low = 2.14 * s + side * .43 * (1 - s * s);
        const target = crest(s);
        const top = Math.atan2(target.x, -target.z);
        const r = Math.hypot(target.x, target.z);
        const strand = samples(8, t => polar(
          mix(.212, r, t) + (.002 * side - .013) * sin(PI * t),
          mix(.404, target.y, t), mix(low, top, t)));
        sweep(m.rope, strand, X, .0017, .0017, 6);
      }
    }
    return shop.finish();
  }

  function ember() {
    const m = {
      shell: new T.MeshStandardMaterial({ color: '#a22c27', metalness: .19, roughness: .36, side: T.DoubleSide }),
      insert: new T.MeshStandardMaterial({ map: weave('#851d1a', '#efd09b', 72, 25), roughness: .82, side: T.DoubleSide })
    };
    const shop = workshop(m);
    const { surface } = shop;
    // Cross-sections track both edges of the slot, as well as front and back
    // skins. Thickness follows the bend rather than a fixed extrusion axis.
    function plate(rows, halfThickness, warp, divisions) {
      const end = rows.length - 1;
      const sections = rows.map((row, j) => {
        const a = rows[Math.max(0, j - 1)], b = rows[Math.min(end, j + 1)];
        const norm = V(0, a.z - b.z, b.y - a.y).normalize();
        return { ...row, norm };
      });
      const point = (j, x, d) => {
        const row = sections[j];
        return warp(x, row).addScaledVector(row.norm, d * halfThickness);
      };
      for (const side of [-1, 1]) {
        for (const face of [-1, 1]) {
          surface(m.shell, divisions, end, (i, j) => {
            const { gap, w } = rows[j];
            const x = side * mix(gap, w, i / divisions);
            return [point(j, x, face), i / divisions, j / end];
          });
        }
        for (const edge of ['w', 'gap']) {
          const sign = edge === 'w' ? 1 : -1;
          surface(m.shell, 6, end, (i, j) => {
            const r = rows[j][edge];
            const v = PI * i / 6;
            const bevel = Math.min(.003, r) * sin(v);
            const p = point(j, side * (r + sign * bevel), cos(v));
            // Collapse the inner wall in continuous areas of the sheet.
            if (edge === 'gap' && !r) p.copy(point(j, 0, 0));
            return [p, i / 6, j / end];
          });
        }
        for (const j of [0, end]) {
          surface(m.shell, divisions, 6, (i, k) => {
            const { w, gap, norm } = sections[j];
            const x = side * mix(gap, w, i / divisions);
            const a = k * PI / 6;
            const p = point(j, x, cos(a));
            p.addScaledVector(V(0, norm.z, -norm.y), (j ? 1 : -1) * .003 * sin(a));
            return [p, i / divisions, k / 6];
          });
        }
      }
    }

    // The toe slot ends in a semicircle before the rear return of the spring.
    const foot = samples(42, t => {
      const z = .239 - t * .342;
      const corner = Math.max(0, (z - .214) / .025);
      const r = sqrt(Math.max(0, 1 - corner * corner));
      const slot = Math.max(0, Math.min(1, (z + .061) / .012));
      return { y: .008, z, w: .124 - .025 * (1 - r), gap: .012 * sqrt(1 - (slot - 1) ** 2) + .015 * (1 - r) };
    });
    const rise = new T.CubicBezierCurve3(
      V(0, .008, -.103), V(0, .008, -.203), V(0, .048, -.227), V(0, .108, -.168));
    const leaf = new T.CubicBezierCurve3(
      V(0, .108, -.168), V(0, .219, -.06), V(0, .326, .061), V(0, .432, .126));
    const bend = rise.getPoints(22).concat(leaf.getPoints(18).slice(1));
    for (const p of bend.slice(1)) {
      foot.push({ y: p.y, z: p.z, w: .124 - .033 * sin(p.y * PI / .432), gap: 0 });
    }
    plate(foot, .008, (x, row) => V(x, row.y, row.z), 12);

    const saddle = samples(36, t => {
      const z = .239 - .384 * t;
      const corner = Math.max(0, (.041 - t * .384) / .041);
      const w = .215 - .041 * (1 - sqrt(Math.max(0, 1 - corner * corner)));
      return { y: .435 - .009 * sin(t * PI), z, w, gap: 0 };
    });
    const turn = new T.CubicBezierCurve3(
      V(0, .435, -.145), V(0, .44, -.193), V(0, .465, -.207), V(0, .490, -.212));
    for (const p of turn.getPoints(16).slice(1)) saddle.push({ y: p.y, z: p.z, w: .215, gap: 0 });
    const eye = y => .268 * Math.max(0, 1 - ((y - .688) / .069) ** 2) ** .83;
    const waist = y => .166 * sqrt(Math.max(0, 1 - ((y - .55) / .044) ** 2));
    const backZ = y => -.212 - .198 * (y - .490);
    const backW = y => {
      if (y > .699) return .333 * sqrt(Math.max(0, 1 - ((y - .699) / .119) ** 1.47));
      const t = (y - .490) / .209;
      return .215 + .118 * (3 * t * t - 2 * t * t * t);
    };
    const stations = [.49, .506, .594, .619, .757, .818];
    for (let k = 1; k < stations.length; k++) {
      const count = [0, 6, 26, 6, 32, 19][k];
      for (let n = 1; n <= count; n++) {
        const y = mix(stations[k - 1], stations[k], .5 - .5 * cos(PI * n / count));
        saddle.push({ y, z: backZ(y), w: backW(y), gap: Math.max(waist(y), eye(y)) });
      }
    }
    const warp = (x, row) => {
      const a = Math.min(1, Math.max(0, (row.y - .435) / .104));
      const roll = a * a * (3 - 2 * a);
      return V(x, row.y + .20 * x * x * (1 - roll), row.z + 1.13 * x * x * roll);
    };
    plate(saddle, .008, warp, 24);
    surface(m.insert, 52, 36, (i, j) => {
      const t = .5 - .5 * cos(PI * j / 36);
      const y = .619 + .138 * t;
      const x = (i / 26 - 1) * (eye(y) + .003);
      return [warp(x, { y, z: backZ(y) - .002 }), x / .545 + .5, 1 - t];
    });
    return shop.finish();
  }

  window.createFurniture = (series, paletteIndex, suite) => {
    if (series === 'tide' || series === 'ember') {
      const piece = series === 'tide' ? tide() : ember();
      piece.name = series;
      return piece;
    }
    const fold = series === 'fold';
    const m = materials(fold, palettes[series][paletteIndex], suite);
    const shop = workshop(m);
    const chair = fold ? foldChair : coveChair;
    if (suite) {
      shop.place(0, -.616, 0);
      chair(shop, m, true, 3);
      for (const side of [-1, 1]) {
        shop.place(1.328 * side, .496, -.748 * side);
        chair(shop, m, true, 1);
      }
      shop.place(0, .534, 0);
      coffeeTable(shop, m, fold);
    } else {
      chair(shop, m, false, 1);
    }
    const group = shop.finish();
    group.name = series + (suite ? '-suite' : '-dining');
    return group;
  };
})();
