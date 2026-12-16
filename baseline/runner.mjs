#!/usr/bin/env node
/**
 * Sandboxed JavaScript simulation runner for Kinesis Phase 0 baseline trials.
 *
 * Executes a submitted JS file inside an isolated Node vm context with no
 * filesystem, network, process, or module access, enforces hard CPU timeouts,
 * validates the Simulation contract, checks purity of particlesAt(t), and
 * writes binary/JSON trajectory output for the independent Python evaluator.
 */

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const key = argv[i];
    if (key.startsWith("--")) {
      args[key.slice(2)] = argv[++i];
    }
  }
  return args;
}

function preprocessCode(rawCode) {
  // Strip accidental markdown fences if present
  let code = rawCode.trim();
  const fenceMatch = code.match(/^```(?:javascript|js|typescript|ts)?\s*\n([\s\S]*?)\n```$/i);
  if (fenceMatch) {
    code = fenceMatch[1];
  }
  // Allow clean ES module exports inside the sandbox without needing module loader
  code = code.replace(/\bexport\s+default\s+/g, "var __defaultExport = ");
  code = code.replace(/\bexport\s+(?=(?:function|class|const|let|var)\b)/g, "");
  return code;
}

function runSandboxed(rawCode, { seed, width, height, fps, totalFrames, timeoutMs }) {
  const result = {
    valid: false,
    error: null,
    is_pure: null,
    purity_max_diff: null,
    num_frames: totalFrames,
    particle_counts: [],
    duplicate_id_frames: 0,
    nonfinite_frames: 0,
    empty_frames: 0,
    id_stable: false,
    ids: null,
    positions_f64_b64: null,
  };

  const sandbox = Object.create(null);
  sandbox.Math = Math;
  sandbox.Number = Number;
  sandbox.Array = Array;
  sandbox.Object = Object;
  sandbox.Int32Array = Int32Array;
  sandbox.Uint32Array = Uint32Array;
  sandbox.Float32Array = Float32Array;
  sandbox.Float64Array = Float64Array;
  sandbox.Map = Map;
  sandbox.Set = Set;
  sandbox.JSON = JSON;
  sandbox.isFinite = isFinite;
  sandbox.isNaN = isNaN;
  sandbox.parseFloat = parseFloat;
  sandbox.parseInt = parseInt;
  sandbox.Error = Error;
  sandbox.TypeError = TypeError;
  sandbox.RangeError = RangeError;
  sandbox.module = { exports: {} };
  sandbox.exports = sandbox.module.exports;
  sandbox.console = { log() {}, warn() {}, error() {} };

  const context = vm.createContext(sandbox, {
    name: "kinesis-sim-sandbox",
    codeGeneration: { strings: false, wasm: false },
  });

  const code = preprocessCode(rawCode);
  const bootstrap = `
${code}
;
(function __resolveSimulation__() {
  if (typeof createSimulation === "function") return createSimulation();
  if (typeof __defaultExport === "function") {
    try { return new __defaultExport(); } catch (_) { return __defaultExport(); }
  }
  if (__defaultExport && typeof __defaultExport.initialize === "function") return __defaultExport;
  if (typeof Simulation === "function") return new Simulation();
  if (typeof simulation === "object" && simulation && typeof simulation.initialize === "function") return simulation;
  if (module && module.exports) {
    const exp = module.exports;
    if (typeof exp.createSimulation === "function") return exp.createSimulation();
    if (typeof exp.Simulation === "function") return new exp.Simulation();
    if (typeof exp === "function") {
      try { return new exp(); } catch (_) { return exp(); }
    }
    if (typeof exp.initialize === "function" && typeof exp.particlesAt === "function") return exp;
  }
  throw new Error("Could not resolve a Simulation object (expected createSimulation() or class Simulation).");
})();
`;

  let sim;
  try {
    sim = vm.runInContext(bootstrap, context, { timeout: timeoutMs });
  } catch (err) {
    result.error = `load_error: ${err?.message || String(err)}`;
    return result;
  }

  if (!sim || typeof sim.initialize !== "function" || typeof sim.particlesAt !== "function") {
    result.error = "interface_error: resolved object missing initialize() or particlesAt()";
    return result;
  }

  sandbox.__sim = sim;
  try {
    vm.runInContext(
      `__sim.initialize(${Number(seed)}, ${Number(width)}, ${Number(height)});`,
      context,
      { timeout: timeoutMs }
    );
  } catch (err) {
    result.error = `initialize_error: ${err?.message || String(err)}`;
    return result;
  }

  const perFrameTimeout = Math.min(timeoutMs, 1000);
  const frames = [];
  let firstIds = null;
  let idStable = true;

  for (let i = 0; i < totalFrames; i++) {
    const t = i / fps;
    let particles;
    try {
      particles = vm.runInContext(`__sim.particlesAt(${t})`, context, { timeout: perFrameTimeout });
    } catch (err) {
      result.error = `particlesAt_error_frame_${i}: ${err?.message || String(err)}`;
      return result;
    }

    if (!Array.isArray(particles)) {
      result.error = `type_error_frame_${i}: particlesAt(${t}) did not return an Array`;
      return result;
    }

    const n = particles.length;
    result.particle_counts.push(n);
    if (n === 0) {
      result.empty_frames++;
      result.error = `empty_output_frame_${i}: particlesAt(${t}) returned 0 particles`;
      return result;
    }

    const seen = new Set();
    const frameMap = new Map();
    for (let j = 0; j < n; j++) {
      const p = particles[j];
      if (!p || typeof p !== "object") {
        result.error = `invalid_particle_frame_${i}_idx_${j}`;
        return result;
      }
      const id = Number(p.id);
      const x = Number(p.x);
      const y = Number(p.y);
      if (!Number.isFinite(id) || !Number.isFinite(x) || !Number.isFinite(y)) {
        result.nonfinite_frames++;
        result.error = `nonfinite_particle_frame_${i}_idx_${j}`;
        return result;
      }
      if (seen.has(id)) {
        result.duplicate_id_frames++;
        result.error = `duplicate_id_frame_${i}_id_${id}`;
        return result;
      }
      seen.add(id);
      frameMap.set(id, [x, y]);
    }

    if (firstIds === null) {
      firstIds = Array.from(seen).sort((a, b) => a - b);
    } else if (idStable) {
      if (seen.size !== firstIds.length) {
        idStable = false;
      } else {
        for (let k = 0; k < firstIds.length; k++) {
          if (!seen.has(firstIds[k])) {
            idStable = false;
            break;
          }
        }
      }
    }
    frames.push(frameMap);
  }

  // Purity check: re-query t = 1.0s after reaching t = 7.0s
  try {
    const checkIdx = Math.min(fps, totalFrames - 1);
    const tCheck = checkIdx / fps;
    const reEval = vm.runInContext(`__sim.particlesAt(${tCheck})`, context, { timeout: perFrameTimeout });
    if (Array.isArray(reEval) && reEval.length === frames[checkIdx].size) {
      let maxDiff = 0.0;
      for (const p of reEval) {
        const ref = frames[checkIdx].get(Number(p.id));
        if (!ref) {
          maxDiff = Infinity;
          break;
        }
        const d = Math.hypot(Number(p.x) - ref[0], Number(p.y) - ref[1]);
        if (d > maxDiff) maxDiff = d;
      }
      result.purity_max_diff = Number.isFinite(maxDiff) ? maxDiff : null;
      result.is_pure = maxDiff < 1e-5;
    } else {
      result.is_pure = false;
    }
  } catch (_) {
    result.is_pure = false;
  }

  // Collect union of all IDs present in every frame for velocity scoring, or all IDs if unstable
  const allIdSet = new Set(firstIds);
  if (!idStable) {
    for (const fm of frames) {
      for (const id of fm.keys()) allIdSet.add(id);
    }
  }
  const orderedIds = Array.from(allIdSet).sort((a, b) => a - b);
  const nIds = orderedIds.length;

  // Store positions as (T, N, 2) float64 with NaN for missing IDs in a frame
  const flat = new Float64Array(totalFrames * nIds * 2);
  flat.fill(Number.NaN);
  for (let i = 0; i < totalFrames; i++) {
    const fm = frames[i];
    const rowBase = i * nIds * 2;
    for (let j = 0; j < nIds; j++) {
      const pt = fm.get(orderedIds[j]);
      if (pt) {
        flat[rowBase + j * 2] = pt[0];
        flat[rowBase + j * 2 + 1] = pt[1];
      }
    }
  }

  result.valid = true;
  result.id_stable = idStable;
  result.ids = orderedIds;
  result.positions_f64_b64 = Buffer.from(flat.buffer).toString("base64");
  return result;
}

function main() {
  const args = parseArgs(process.argv);
  const codePath = args.code;
  const outPath = args.out;
  if (!codePath || !outPath) {
    console.error("Usage: node runner.mjs --code <sim.js> --out <traj.json> [--seed 42] [--width 1280] [--height 720] [--fps 60] [--frames 420] [--timeout 5000]");
    process.exit(2);
  }
  const rawCode = fs.readFileSync(codePath, "utf8");
  const out = runSandboxed(rawCode, {
    seed: Number(args.seed ?? 42),
    width: Number(args.width ?? 1280),
    height: Number(args.height ?? 720),
    fps: Number(args.fps ?? 60),
    totalFrames: Number(args.frames ?? 420),
    timeoutMs: Number(args.timeout ?? 5000),
  });
  fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(out));
}

main();
