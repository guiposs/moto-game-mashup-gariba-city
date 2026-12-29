import * as THREE from 'three';

// Acabamentos PBR da moto e do piloto. metal: 1 reflete o céu com a própria cor; 0 não é metal (tinta, couro, borracha, tecido).
// rough: 0 espelho, 1 fosco. sky: força do reflexo do céu. coat: verniz por cima da tinta. glow: luz própria, sobre a cor de emissão do modelo. sheen: penugem clara do tecido visto de lado, no lugar de brilho.
export const FINISH = {
  Cromo: { metal: 1, rough: .07, sky: 1.5 }, Aluminio: { metal: 1, rough: .26, sky: 1.35 }, Escape: { metal: 1, rough: .2, sky: 1.35 }, Bronze: { metal: 1, rough: .3, sky: 1.4 },
  Motor: { metal: 1, rough: .42, sky: 1.3 }, Quadro: { metal: 0, rough: .4, sky: 1, coat: .6 }, PretoFosco: { metal: 0, rough: .7, sky: .6 },
  Pintura: { metal: 0, rough: .5, sky: .5, coat: 1 }, Faixa: { metal: 0, rough: .5, sky: .5, coat: 1 },
  Vidro: { metal: 1, rough: .04, sky: 1.2 }, Lente: { metal: 0, rough: .08, sky: 1, glow: 5 }, Pisca: { metal: 0, rough: .25, sky: 1, glow: 1 }, LanternaVermelha: { metal: 0, rough: .2, sky: 1, glow: 1.5 },
  Borracha: { metal: 0, rough: .95, sky: .35 }, Couro: { metal: 0, rough: .58, sky: .6 },
  jeans: { metal: 0, rough: .95, sky: .35 }, pele: { metal: 0, rough: .6, sky: .5 }, bota: { metal: 0, rough: .55, sky: .6 }, luva: { metal: 0, rough: .75, sky: .45 }, capacete: { metal: 0, rough: .5, sky: .6, coat: 1 }, viseira: { metal: 0, rough: .05, sky: 1.6, coat: 1 },
};
let sky = null; const made = [];
/** Céu refletido pelos materiais; pode chegar depois deles. */
export const reflect = env => { sky = env; for (const m of made) { m.envMap = env; m.needsUpdate = true; } };

/** Material `name` da tabela, com o que mais vier em `o` (cor, emissivo…). */
export function finish(name, o = {}) {
  const f = FINISH[name]; if (!f) throw new Error(`acabamento sem definição: ${name}`);
  const m = new (f.coat || f.sheen ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ ...o, name, metalness: f.metal, roughness: f.rough, envMap: sky, envMapIntensity: f.sky, emissiveIntensity: f.glow ?? 1 });
  if (f.coat) { m.clearcoat = f.coat; m.clearcoatRoughness = .06; }
  if (f.sheen) { m.sheen = f.sheen; m.sheenRoughness = .7; m.sheenColor.set('#b9c4d6'); m.specularIntensity = .25; }
  made.push(m); return m;
}
