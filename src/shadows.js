import * as THREE from 'three';

/**
 * Sombra suave com penumbra variável (PCSS): nítida perto do objeto, borrada longe.
 * Substitui o filtro do BasicShadowMap, que é o único que entrega a profundidade crua.
 * width/depth = tamanho da câmera de sombra em metros; soft = metros de borrão por metro de distância.
 */
export function softShadows({ width, depth, soft }) {
  const src = THREE.ShaderChunk.shadowmap_pars_fragment;
  const a = src.lastIndexOf('float getShadow( sampler2D shadowMap'), b = src.indexOf('#endif\n\t#if NUM_SUN_LIGHT_SHADOWS', a);
  if (a < 0 || b < 0) throw new Error('shader de sombra do Three.js mudou; revise src/shadows.js');
  THREE.ShaderChunk.shadowmap_pars_fragment = src.slice(0, a) + `
    vec2 softDisk( int i, float n, float phi ) {
      float r = sqrt( ( float( i ) + .5 ) / n ), t = float( i ) * 2.399963 + phi; return vec2( cos( t ), sin( t ) ) * r;
    }
    float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
      vec3 p = shadowCoord.xyz / shadowCoord.w;
      // Inclinação da superfície vista do sol: sem isso, um filtro largo faz o chão sombrear a si mesmo
      vec3 dx = dFdx( p ), dy = dFdy( p ); float det = dx.x * dy.y - dx.y * dy.x;
      vec2 slope = abs( det ) < 1e-14 ? vec2( 0. ) : vec2( dy.y * dx.z - dx.y * dy.z, dx.x * dy.z - dy.x * dx.z ) / det;
      slope = clamp( slope, -${(6 * width / depth).toFixed(4)}, ${(6 * width / depth).toFixed(4)} );
      vec2 edge = min( p.xy, 1. - p.xy ); float fade = smoothstep( 0., .06, min( edge.x, edge.y ) ); // some aos poucos na borda da área
      if ( fade <= 0. || p.z > 1. ) return 1.;
      float phi = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) * 6.2831853;
      float z = p.z + shadowBias, gap = 0., hits = 0.;
      for ( int i = 0; i < 16; i ++ ) { // 1) quem está na frente do sol, e a que distância?
        vec2 o = softDisk( i, 16., phi ); o *= length( o ) * ${(1.1 / width).toFixed(6)}; // mais amostras no centro: não perde peitoril nem poste
        float g = z + dot( slope, o ) - textureLod( shadowMap, p.xy + o, 0. ).r;
        if ( g > 0. ) { gap += g; hits += 1.; }
      }
      if ( hits < .5 ) return 1.;
      float r = clamp( gap / hits * ${(depth * soft).toFixed(4)}, .06, 1.1 ) * ${(1 / width).toFixed(6)}, lit = 0.; // 2) borrão proporcional
      for ( int i = 0; i < 24; i ++ ) {
        vec2 o = softDisk( i, 24., phi ) * r;
        lit += step( z + dot( slope, o ), textureLod( shadowMap, p.xy + o, 0. ).r );
      }
      return mix( 1., lit / 24., shadowIntensity * fade );
    }
  ` + src.slice(b);
}

/** Prende o alvo à grade de pixels da sombra, para as bordas não tremerem quando a câmera anda. */
export function snapper(sunDir, texel) {
  const right = new THREE.Vector3(), up = new THREE.Vector3();
  return v => { // o sol anda: refaz os eixos a cada quadro
    right.set(0, 1, 0).cross(sunDir).normalize(); up.copy(sunDir).cross(right);
    const r = v.dot(right), u = v.dot(up);
    return v.addScaledVector(right, Math.round(r / texel) * texel - r).addScaledVector(up, Math.round(u / texel) * texel - u);
  };
}
