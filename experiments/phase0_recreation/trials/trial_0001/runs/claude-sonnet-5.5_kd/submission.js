function createSimulation() {
  var CX = 680.534, CY = 311.570, OMEGA = -1.42947;
  var S = 1.25;
  var base = [];

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var clusters = [
    [495, 110, 16, 15, 0.0, 150],
    [729, 262, 7, 12, 0.0, 80],
    [579, 303, 15, 15, 0.0, 120],
    [384, 316, 19, 8, 1.05, 190],
    [458, 335, 15, 12, 0.0, 170],
    [480, 322, 12, 11, 0.0, 110],
    [440, 335, 25, 20, 0.0, 30],
    [495, 200, 90, 90, 0.0, 0]
  ];

  function build(seed) {
    var rnd = mulberry32((seed | 0) ^ 0x9E3779B9);
    function gauss() {
      var u = Math.max(rnd(), 1e-12), v = rnd();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }
    base = [];
    var id = 0;
    for (var c = 0; c < clusters.length; c++) {
      var k = clusters[c];
      var ca = Math.cos(k[4]), sa = Math.sin(k[4]);
      for (var i = 0; i < k[5]; i++) {
        var a = gauss() * k[2], b = gauss() * k[3];
        var x = k[0] + a * ca - b * sa;
        var y = k[1] + a * sa + b * ca;
        base.push({ id: id++, x: x * S, y: y * S });
      }
    }
    while (base.length < 1000) {
      var kk = clusters[Math.floor(rnd() * 6)];
      var px = kk[0] + gauss() * kk[2] * 1.6;
      var py = kk[1] + gauss() * kk[3] * 1.6;
      base.push({ id: id++, x: px * S, y: py * S });
    }
  }

  build(1);

  return {
    initialize: function (seed, width, height) {
      build(typeof seed === 'number' && isFinite(seed) ? seed : 1);
    },
    particlesAt: function (tSeconds) {
      var th = OMEGA * tSeconds;
      var cs = Math.cos(th), sn = Math.sin(th);
      var out = new Array(base.length);
      for (var i = 0; i < base.length; i++) {
        var p = base[i];
        var dx = p.x - CX, dy = p.y - CY;
        out[i] = {
          id: p.id,
          x: CX + cs * dx - sn * dy,
          y: CY + sn * dx + cs * dy
        };
      }
      return out;
    }
  };
}
