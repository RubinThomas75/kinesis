function createSimulation() {
  var W = 1280, H = 720;
  var PERIOD = 4.4;
  var parts = [];
  var S = 1.25;

  var keys = {
    A: [[495,110],[452,140],[418,178],[400,225],[403,275],[420,325],[455,365],[500,395],[550,390],[600,385],[645,355],[670,315],[685,265],[685,210],[660,160],[625,125],[575,105],[520,105]],
    B: [[385,315],[415,370],[460,405],[525,420],[595,410],[650,385],[690,350],[710,285],[715,225],[700,175],[640,100],[600,90],[545,78],[480,90],[445,105],[385,165],[380,225],[372,265]],
    C: [[465,330],[500,355],[540,365],[582,360],[620,340],[645,305],[660,265],[660,228],[640,185],[615,155],[580,135],[540,130],[497,140],[463,165],[438,198],[430,235],[430,275],[440,310]],
    D: [[580,300],[597,285],[603,265],[608,243],[600,222],[587,203],[570,188],[547,185],[525,185],[505,195],[490,213],[483,238],[480,265],[487,278],[500,295],[520,310],[545,315],[565,312]],
    E: [[728,262],[722,195],[693,137],[647,93],[580,67],[520,67],[455,87],[403,125],[370,185],[358,248],[370,315],[405,368],[460,415],[520,430],[583,430],[640,405],[690,360],[720,300]]
  };

  var specs = [
    { k: 'A', n: 200, sx: 17, sy: 17, ang0: 0, w: 0 },
    { k: 'B', n: 200, sx: 28, sy: 11, ang0: 1.1, w: -Math.PI / PERIOD },
    { k: 'C', n: 250, sx: 20, sy: 19, ang0: 0.5, w: 0 },
    { k: 'D', n: 200, sx: 16, sy: 16, ang0: 0, w: 0 },
    { k: 'E', n: 150, sx: 9, sy: 15, ang0: 0.2, w: 0 }
  ];

  var N = 18;
  var times = [];
  for (var i = 0; i < N; i++) times.push(i * 0.25);
  times.push(PERIOD);

  function mulberry(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function gauss(r) {
    var u = Math.max(r(), 1e-9), v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  function pt(arr, idx) {
    var m = N;
    idx = ((idx % m) + m) % m;
    return arr[idx];
  }
  function tm(idx) {
    if (idx < 0) return times[N + idx] - PERIOD;
    if (idx >= N) return times[idx - N] + PERIOD;
    return times[idx];
  }

  function center(arr, t) {
    t = ((t % PERIOD) + PERIOD) % PERIOD;
    var k = 0;
    for (var i = 0; i < N; i++) {
      if (t >= times[i]) k = i;
    }
    var t0 = times[k];
    var t1 = (k + 1 < N) ? times[k + 1] : PERIOD;
    var h = t1 - t0;
    var s = (t - t0) / h;
    var p0 = pt(arr, k), p1 = pt(arr, k + 1);
    var pm = pt(arr, k - 1), pp = pt(arr, k + 2);
    var tmn = tm(k - 1), tpl = tm(k + 2);
    var out = [0, 0];
    var s2 = s * s, s3 = s2 * s;
    var h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s;
    var h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
    for (var d = 0; d < 2; d++) {
      var m0 = (p1[d] - pm[d]) / (t1 - tmn);
      var m1 = (pp[d] - p0[d]) / (tpl - t0);
      out[d] = h00 * p0[d] + h10 * h * m0 + h01 * p1[d] + h11 * h * m1;
    }
    return out;
  }

  var sim = {
    initialize: function (seed, width, height) {
      W = width || 1280; H = height || 720;
      var rnd = mulberry((seed | 0) ^ 0x9e3779b9);
      parts = [];
      var id = 0;
      for (var c = 0; c < specs.length; c++) {
        var sp = specs[c];
        for (var j = 0; j < sp.n; j++) {
          var gx = gauss(rnd), gy = gauss(rnd);
          if (gx > 2.8) gx = 2.8; if (gx < -2.8) gx = -2.8;
          if (gy > 2.8) gy = 2.8; if (gy < -2.8) gy = -2.8;
          parts.push({ id: id++, c: c, lx: gx * sp.sx * S, ly: gy * sp.sy * S });
        }
      }
    },
    particlesAt: function (t) {
      if (!isFinite(t)) t = 0;
      var cs = [];
      for (var c = 0; c < specs.length; c++) {
        var ctr = center(keys[specs[c].k], t);
        cs.push({ x: ctr[0] * S * W / 1280, y: ctr[1] * S * H / 720, ang: specs[c].ang0 + specs[c].w * t });
      }
      var out = new Array(parts.length);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        var cc = cs[p.c];
        var ca = Math.cos(cc.ang), sa = Math.sin(cc.ang);
        var x = cc.x + p.lx * ca - p.ly * sa;
        var y = cc.y + p.lx * sa + p.ly * ca;
        out[i] = { id: p.id, x: x, y: y };
      }
      return out;
    }
  };
  sim.initialize(1, 1280, 720);
  return sim;
}
