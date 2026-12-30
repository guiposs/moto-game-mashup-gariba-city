import * as THREE from 'three';

const VS = 'varying vec2 uv_; void main() { uv_ = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
const BAYER = 'float bayer(vec2 p) { ivec2 q = ivec2(p) & 3; int a = q.x ^ q.y; return float(((a & 1) << 3) | ((q.y & 1) << 2) | (a & 2) | ((q.y & 2) >> 1)) / 16. + .03125; }';

/**
 * Luz volumétrica: percorre o ar entre a câmera e cada superfície (ou o céu) e soma o que está ao sol.
 * Calculada em até 400 linhas, qualquer que seja a tela, e ampliada respeitando a profundidade, para não vazar nos contornos.
 */
export function createVolumetric(renderer, sun, sunDir) {
  const scene = new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
  const air = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const right = new THREE.Vector3(0, 1, 0).cross(sunDir).normalize(), up = sunDir.clone().cross(right);
  const strength = { value: 1 }, depth = { value: scene.depthTexture }, range = { value: new THREE.Vector2() };

  const march = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VS,
    uniforms: { tDepth: depth, uRange: range, tShadow: { value: null }, uShadowM: { value: sun.shadow.matrix }, uInv: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() },
      uSun: { value: sunDir }, uRight: { value: right }, uUp: { value: up }, uTime: { value: 0 } },
    fragmentShader: `varying vec2 uv_; uniform highp sampler2D tDepth, tShadow; uniform mat4 uShadowM, uInv; uniform vec3 uCam, uSun, uRight, uUp; uniform vec2 uRange; uniform float uTime;
      ${BAYER}
      float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), f.x), f.y); }
      void main() {
        float z = texture2D(tDepth, uv_).r; vec4 w = uInv * vec4(vec3(uv_, z) * 2. - 1., 1.); vec3 ray = w.xyz / w.w - uCam; float dist = length(ray); ray /= dist;
        float len = min(dist, 85.), sum = 0., k = bayer(gl_FragCoord.xy);
        // feixes: abrem em leque a partir do sol, como a luz por frestas nas nuvens
        // ponytail: dependem da direção do olhar, não de nuvens reais; deslizam devagar com a posição da moto
        vec2 fan = vec2(dot(ray, uRight), dot(ray, uUp)), at = vec2(dot(uCam, uRight), dot(uCam, uUp)) * .012 + uTime * .03; float off = length(fan); fan /= max(off, 1e-4);
        float a = max(dot(ray, uSun), 0.);
        float beam = smoothstep(.3, .8, n2(fan * 9. + at) * .6 + n2(fan * 21. - at) * .4) * smoothstep(.03, .3, off);
        beam *= smoothstep(.35, .85, a) * smoothstep(12., 70., dist); // só contra o sol, e nunca riscando o chão perto da moto
        for (int i = 0; i < 20; i++) {
          float t = (float(i) + k) / 20.; vec3 p = uCam + ray * len * t;
          vec3 c = (uShadowM * vec4(p, 1.)).xyz; float lit = 1.;
          if (all(greaterThan(c.xy, vec2(0.))) && all(lessThan(c.xy, vec2(1.)))) lit = step(c.z - .0004, textureLod(tShadow, c.xy, 0.).r);
          sum += lit * (.2 + 1.9 * beam) * exp(-max(0., p.y - uCam.y) * .035); // ar mais denso perto do chão
        }
        float phase = .3 + .45 * a + .9 * pow(a, 5.);
        gl_FragColor = vec4(vec3(1., .85, .6) * (1. - exp(-.011 * len * sum / 20.)) * phase, min(dist, 2000.));
      }` });

  // halo: só o que passa do branco (luzes acesas, reflexo do sol no metal) espalha brilho; o céu fica de fora. Um quarto da tela, duas passadas
  const halo = { value: 1 }, [glowA, glowB] = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, depthBuffer: false }));
  const bloom = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VS, uniforms: { tIn: { value: null }, tDepth: depth, uStep: { value: new THREE.Vector2() }, uPick: { value: 0 } },
    fragmentShader: `varying vec2 uv_; uniform sampler2D tIn; uniform highp sampler2D tDepth; uniform vec2 uStep; uniform float uPick;
      vec3 get(vec2 u) { vec3 c = textureLod(tIn, u, 0.).rgb; if (uPick < .5) return c; float m = max(c.r, max(c.g, c.b)); return textureLod(tDepth, u, 0.).r < 1. ? min(c, vec3(6.)) * smoothstep(1.25, 1.9, m) : vec3(0.); }
      void main() { vec3 s = vec3(0.); float n = 0.; for (int i = -8; i <= 8; i++) { float t = float(i), w = exp(-t * t / 22.); s += get(uv_ + uStep * t) * w; n += w; } gl_FragColor = vec4(s / n, 1.); }` });

  const blur = { value: 1 }, focus = { value: 1 }, grade = { value: 1 }; // desfoque de movimento, profundidade de campo e cor: 0 desliga, 1 é o padrão

  const mix = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VS,
    uniforms: { tScene: { value: scene.texture }, tAir: { value: air.texture }, tDepth: depth, uRange: range, uStrength: strength, uAir: { value: new THREE.Vector2() },
      uInv: march.uniforms.uInv, uPrev: { value: new THREE.Matrix4() }, uBike: { value: new THREE.Vector3() }, uBlur: { value: 0 }, uFocus: focus, uGrade: grade, uAspect: { value: 1 }, tHalo: { value: glowB.texture }, uHalo: { value: 1 } },
    fragmentShader: `varying vec2 uv_; uniform sampler2D tScene, tAir, tHalo; uniform float uHalo; uniform highp sampler2D tDepth; uniform vec2 uAir, uRange; uniform float uStrength, uBlur, uAspect, uFocus, uGrade; uniform mat4 uInv, uPrev; uniform vec3 uBike;
      ${BAYER}
      vec3 world(vec2 u, float z) { vec4 w = uInv * vec4(vec3(u, z) * 2. - 1., 1.); return w.xyz / w.w; }
      // desfoque de movimento: compara onde cada ponto da cidade está agora e onde estava no quadro anterior; a moto fica nítida
      // ponytail: só a câmera gera desfoque; pneus girando e folhas voando não, precisaria de um alvo com velocidades
      // profundidade de campo: nítido de ~4 a 90 m; o fundo e o que passa colado à câmera amaciam. Mesmas 8 amostras para os dois desfoques
      float metres(float z) { return min(2000., uRange.x * uRange.y / (uRange.y - z * (uRange.y - uRange.x))); }
      vec3 blurred(vec3 c, float z, float d) {
        vec3 p = world(uv_, z); vec4 q = uPrev * vec4(p, 1.); float away = smoothstep(1.25, 2.4, distance(p, uBike));
        vec2 v = uBlur > 0. && q.w > 0. ? (uv_ - (q.xy / q.w * .5 + .5)) * uBlur * away : vec2(0.);
        float l = length(v * vec2(uAspect, 1.)), coc = uFocus * away * (.0036 * smoothstep(90., 420., d) + .006 * smoothstep(4., 1.5, d)); if (l + coc < .001) return c;
        v *= min(1., .05 / max(l, 1e-5)); vec3 s = c; float n = 1., k = bayer(gl_FragCoord.xy), lens = coc / (coc + l);
        for (int i = 0; i < 8; i++) {
          float t = (float(i) + k) / 8., a = float(i) * 2.4 + k * 6.283; vec2 u = uv_ + v * (t - .5) + vec2(cos(a) / uAspect, sin(a)) * sqrt(t) * coc; if (u != clamp(u, 0., 1.)) continue;
          float tz = textureLod(tDepth, u, 0.).r, w = step(1.25, distance(world(u, tz), uBike)) * mix(1., step(d * .6, metres(tz)), lens); // o que está nítido na frente não mancha o fundo
          s += textureLod(tScene, u, 0.).rgb * w; n += w;
        }
        return s / n;
      }
      // correção de cor, já no espaço da tela: contraste em S, sombras frias, luzes quentes, cores apagadas mais vivas, vinheta
      vec3 graded(vec3 c) {
        c = clamp(c, 0., 1.); vec3 g = mix(c, c * c * (3. - 2. * c), .32); float y = dot(g, vec3(.2126, .7152, .0722));
        g += mix(vec3(-.012, .002, .03), vec3(.022, .008, -.014), smoothstep(.1, .7, y)) * (1. - smoothstep(.6, .9, y));
        float sat = max(g.r, max(g.g, g.b)) - min(g.r, min(g.g, g.b)); g = mix(vec3(y), g, 1. + .28 * (1. - sat));
        vec2 e = uv_ - .5; g *= 1. - .42 * dot(e, e);
        return mix(c, g, uGrade);
      }
      void main() {
        vec3 c = texture2D(tScene, uv_).rgb;
        float z = texture2D(tDepth, uv_).r, d = metres(z); c = blurred(c, z, d);
        c += texture2D(tHalo, uv_).rgb * .7 * uHalo;
        ivec2 q = ivec2(floor(uv_ * uAir - 1.5)), top = ivec2(uAir) - 1; vec3 s = vec3(0.); float n = 1e-5;
        if (uStrength > 0.) for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) { // 4x4 desfaz exatamente o pontilhado da etapa anterior
          vec4 a = texelFetch(tAir, clamp(q + ivec2(x, y), ivec2(0), top), 0); float w = 1. / (.02 + abs(a.a - d) / d); s += a.rgb * w; n += w;
        }
        gl_FragColor = vec4(c + s / n * uStrength * max(vec3(.12), 1. - c), 1.); // clareia menos o que já está claro: o céu não estoura
        #include <colorspace_fragment>
        gl_FragColor.rgb = graded(gl_FragColor.rgb) + (bayer(gl_FragCoord.xy) - .5) / 255.; // o pontilhado mínimo evita faixas no céu
      }` });

  const quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), march); quad.frustumCulled = false;
  const flat = new THREE.Scene(), cam = new THREE.Camera(), size = new THREE.Vector2(); flat.add(quad);
  const pass = (material, target) => { quad.material = material; renderer.setRenderTarget(target); renderer.render(flat, cam); };
  const last = new THREE.Vector3(Infinity, 0, 0), forca = mix.uniforms.uStrength = { value: 0 }; let leve = 0;
  return {
    /** 0: tudo; 1: sem feixes de luz nem profundidade de campo, com menos suavização; 2: só a correção de cor. */
    nivel(n) { if (n === leve) return; leve = n; const s = [4, 2, 0][n]; if (scene.samples !== s) { scene.samples = s; scene.dispose(); } }, get leve() { return leve; },
    halo, blur, focus, grade, strength, scene, air, march, mix, // expostos para testes no console
    resize() {
      renderer.getDrawingBufferSize(size); scene.setSize(size.x, size.y);
      const k = Math.min(.5, 400 / size.y); air.setSize(Math.ceil(size.x * k), Math.ceil(size.y * k)); mix.uniforms.uAir.value.set(air.width, air.height); for (const t of [glowA, glowB]) t.setSize(Math.ceil(size.x / 4), Math.ceil(size.y / 4));
    },
    render(world, camera, bike, dt = 0) {
      renderer.setRenderTarget(scene); renderer.render(world, camera);
      right.set(0, 1, 0).cross(sunDir).normalize(); up.copy(sunDir).cross(right); // o sol anda
      const u = march.uniforms, auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
      u.tShadow.value = sun.shadow.map.depthTexture; u.uInv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); u.uCam.value.copy(camera.position); u.uTime.value = performance.now() / 1000;
      range.value.set(camera.near, camera.far);
      const m = mix.uniforms; m.uBike.value.copy(bike); m.uBike.value.y += 1; m.uAspect.value = camera.aspect;
      const feixes = leve < 1 && strength.value > .02; forca.value = feixes ? strength.value : 0; focus.value = leve ? 0 : 1; const brilho = leve < 2 ? halo.value : 0; m.uHalo.value = brilho; // sem sol direto não há feixe a calcular
      m.uBlur.value = leve < 2 && dt > 0 && last.distanceTo(camera.position) < 5 ? blur.value / 60 / dt : 0; // mesmo rastro a 30, 60 ou 120 fps; nada em saltos de câmera
      if (feixes) pass(march, air); if (brilho > 0) { const b = bloom.uniforms; b.tIn.value = scene.texture; b.uPick.value = 1; b.uStep.value.set(1 / glowA.width, 0); pass(bloom, glowA); b.tIn.value = glowA.texture; b.uPick.value = 0; b.uStep.value.set(0, 1 / glowA.height); pass(bloom, glowB); } pass(mix, null); renderer.shadowMap.autoUpdate = auto;
      m.uPrev.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); last.copy(camera.position);
    },
  };
}
