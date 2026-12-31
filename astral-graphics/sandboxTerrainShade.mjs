// Kaivetun maan tummuuskerroin hiekkalaatikon maaston vertex-väreille.
// 1 = koskematon pinta, 0.4 = syvin kaivu. Tummuus on suhteessa
// kaivusyvyyteen: tuore kaivettu maa on tummempaa ja kosteampaa.
// Nostettu maa (puskulevyn valli, y > 0) pysyy alkuperäisen värisenä,
// samoin täytetty kuoppa palautuu vaaleaksi kun sen pinta nousee takaisin.
export function dugTerrainShade(y) {
  const depth = Math.max(0, -y);
  const f = Math.min(1, depth / 0.9);
  return 1 - 0.6 * f;
}
