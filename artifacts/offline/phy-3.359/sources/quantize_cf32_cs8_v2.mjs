// Own finite, file-only CF32LE -> interleaved signed-I/Q byte conversion.
// No device, subprocess, socket, DSP, FCS operation, or RF/calibration assertion.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT = path.resolve(HERE, '../../../..');
export const PRODUCER_ROOT = path.resolve(HERE, '../phy-generator/generated');
export const OUTPUT_ROOT = path.join(HERE, 'generated-v2');
export const LIMITS = Object.freeze({ manifestBytes: 32768, cf32Bytes: 339048,
  maxPSDUBytes: 1528, maxSamples: 42381, declaredComplexPeak: 0.5,
  peakTolerance: 2 ** -21 });
const SHA = /^[0-9a-f]{64}$/;
export function fail(code, message) { const e = new Error(`${code}: ${message}`); e.code = code; throw e; }
export function sha256(bytes) { return createHash('sha256').update(bytes).digest('hex'); }
function requireValue(ok, code, message) { if (!ok) fail(code, message); }
function inside(base, candidate) {
  const rel = path.relative(base, candidate);
  return rel !== '' && !path.isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${path.sep}`);
}
function ownRunName(name) {
  requireValue(typeof name === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(name)
    && !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(name), 'E_RUN_NAME', 'single new directory name required');
  return name;
}
function projectPath(text) {
  requireValue(typeof text === 'string' && text.length > 0 && text.length <= 240
    && !/[\x00-\x1f]/.test(text) && !/^[\\/]{2}/.test(text)
    && !/^[A-Za-z][A-Za-z0-9+.-]*:\/\//.test(text)
    && !/^[A-Za-z]:[^\\/]/.test(text), 'E_PATH', 'ordinary project path required');
  const rest = /^[A-Za-z]:[\\/]/.test(text) ? text.slice(2) : text;
  requireValue(!rest.includes(':'), 'E_PATH', 'device/stream path rejected');
  const absolute = path.resolve(PROJECT, text);
  requireValue(inside(PROJECT, absolute), 'E_PATH', 'path outside project');
  return absolute;
}
// Reject existing links/junctions in this project path. This is a trusted local
// worktree check, not a sandbox against hostile concurrent directory mutation.
function noLinks(absolute, includeLeaf = true) {
  requireValue(inside(PROJECT, absolute), 'E_PATH', 'path outside project');
  const components = path.relative(PROJECT, absolute).split(path.sep);
  let current = PROJECT;
  for (const component of components.slice(0, includeLeaf ? undefined : -1)) {
    current = path.join(current, component);
    const stat = fs.lstatSync(current);
    requireValue(!stat.isSymbolicLink(), 'E_PATH_LINK', 'link/junction rejected');
  }
  requireValue(fs.realpathSync(PROJECT) === PROJECT, 'E_PROJECT', 'project root must be canonical');
}
function regularRead(absolute, maximum) {
  noLinks(absolute);
  const resolved = fs.realpathSync(absolute);
  requireValue(inside(PROJECT, resolved), 'E_PATH', 'resolved path outside project');
  const fd = fs.openSync(absolute, 'r');
  try {
    const before = fs.fstatSync(fd, { bigint: true });
    requireValue(before.isFile() && before.size > 0n && before.size <= BigInt(maximum),
      'E_FILE_BUDGET', 'bounded nonempty regular file required');
    const buffer = Buffer.alloc(maximum + 1);
    let used = 0;
    while (used < buffer.length) {
      const n = fs.readSync(fd, buffer, used, buffer.length - used, null);
      if (n === 0) break;
      used += n;
    }
    const after = fs.fstatSync(fd, { bigint: true });
    requireValue(used <= maximum && BigInt(used) === before.size
      && after.size === before.size && after.mtimeNs === before.mtimeNs
      && after.ctimeNs === before.ctimeNs && fs.realpathSync(absolute) === resolved,
    'E_FILE_CHANGED', 'size or identity changed while reading');
    return Buffer.from(buffer.subarray(0, used));
  } finally { fs.closeSync(fd); }
}
function relative(absolute) { return path.relative(PROJECT, absolute).split(path.sep).join('/'); }

// Eigener generischer V6-Softwarevertrag: dynamische MCS0-Geometrie.
// Deklarationen und SHA binden Herkunftsbytes, authentisieren keinen DSP-/RF-Lauf.
export function shapeForLength(length) {
  requireValue(Number.isInteger(length) && length >= 4 && length <= LIMITS.maxPSDUBytes,
    'E_PSDU_LENGTH', 'own software PSDU including FCS must have 4..1528 bytes');
  const data = Math.ceil((16 + 8 * length + 6) / 24);
  const core = (4 + 1 + data) * 80;
  return { data, pad: data * 24 - (16 + 8 * length + 6), core,
    burst: core + 1, samples: core + 1101, bytes: (core + 1101) * 8 };
}
export function validateOwnManifest(m) {
  requireValue(m && typeof m === 'object' && !Array.isArray(m), 'E_MANIFEST', 'object required');
  const g = shapeForLength(m.PSDU_bytes);
  const expected = { status: 'SOFTWARE_WAVEFORM_REQUIRES_INDEPENDENT_DECODING',
    software_only: true, RF_transmitted: false, exporter_revision: 6, input_profile: 'own-synthetic',
    PSDU_octets_preserved: true, FCS_included: true, FCS_appended_by_PHY: false,
    expected_receiver_bytes_without_FCS: m.PSDU_bytes - 4, DATA_symbols: g.data, DATA_PAD_bits: g.pad,
    nominal_core_samples: g.core, expected_tagged_burst_samples: g.burst,
    CAM_body_encoded_or_validated: false, CAM_service_conformance_proved: false,
    standard_conformance_proved: false, RF_validated: false,
    sample_rate: 10000000, datatype: 'cf32_le', samples: g.samples, bytes: g.bytes,
    tagged_burst_samples: g.burst, front_zeros: 100, tail_zeros: 1000,
    MCS: 0, modulation: 'BPSK 1/2', nominal_data_rate_bps: 3000000,
    baseband_center_frequency_measured: false, independent_decoder_pass: false,
    mapper_MAX_PSDU_shared_RX_bound: LIMITS.maxPSDUBytes };
  for (const [key, value] of Object.entries(expected)) requireValue(m[key] === value, 'E_MANIFEST_FIELD', key);
  for (const key of ['IQ_sha256', 'PSDU_sha256']) {
    requireValue(typeof m[key] === 'string' && SHA.test(m[key]), 'E_MANIFEST_HASH', key);
  }
  const b = m.input_binding;
  requireValue(b && typeof b === 'object' && !Array.isArray(b), 'E_MANIFEST_BINDING', 'input_binding');
  for (const [key, value] of Object.entries({ profile: 'own-synthetic',
    input_schema: 'notfunk-own-mpdu-phy-input-v2', origin: 'own-synthetic',
    input_bytes: m.PSDU_bytes, input_sha256: m.PSDU_sha256,
    FCS_included: true, FCS_verified_before_DSP: true,
    codec_provenance_interpreted_or_verified_by_DSP: false,
    CAM_service_conformance_proved: false, standard_conformance_proved: false, RF_validated: false })) {
    requireValue(b[key] === value, 'E_MANIFEST_BINDING', key);
  }
  requireValue(typeof b.input_manifest_sha256 === 'string' && SHA.test(b.input_manifest_sha256),
    'E_MANIFEST_BINDING', 'input manifest SHA256 declaration');
  requireValue(typeof b.CAM_body_codec_evidence_declared === 'boolean', 'E_MANIFEST_BINDING', 'codec evidence declaration');
  requireValue(Number.isInteger(b.FCS_uint32) && b.FCS_uint32 >= 0 && b.FCS_uint32 <= 0xffffffff,
    'E_MANIFEST_BINDING', 'FCS metadata must be uint32; converter does not decode or verify FCS');
  return Object.freeze({ profile: 'own-synthetic', PSDU_bytes: m.PSDU_bytes, PSDU_sha256: m.PSDU_sha256,
    samples: m.samples, bytes: m.bytes, IQ_sha256: m.IQ_sha256, sample_rate: m.sample_rate });
}

export function roundNearestTiesEven(value) {
  requireValue(Number.isFinite(value), 'E_NUMBER', 'finite number required');
  const floor = Math.floor(value), part = value - floor;
  const rounded = part < 0.5 ? floor : part > 0.5 ? floor + 1 : floor % 2 === 0 ? floor : floor + 1;
  return rounded === 0 ? 0 : rounded;
}
function quantizerOptions({ scale, headroomCounts, reconstruct = false } = {}) {
  requireValue(typeof scale === 'number' && Number.isFinite(scale) && scale > 0,
    'E_SCALE', 'explicit positive finite integer-counts-per-normalized-component scale required');
  requireValue(Number.isInteger(headroomCounts) && headroomCounts >= 0 && headroomCounts <= 126,
    'E_HEADROOM', 'explicit integer reserve 0..126 required');
  requireValue(typeof reconstruct === 'boolean', 'E_RECONSTRUCT', 'boolean required');
  const lower = -128 + headroomCounts, upper = 127 - headroomCounts;
  requireValue(scale * (LIMITS.declaredComplexPeak + LIMITS.peakTolerance) <= Math.min(-lower, upper),
    'E_SCALE_HEADROOM', 'declared peak envelope would exceed reserved integer interval');
  return { scale, headroomCounts, reconstruct, lower, upper };
}

export function quantizeCF32LE(bytes, options) {
  requireValue(Buffer.isBuffer(bytes) && bytes.length > 0 && bytes.length <= LIMITS.cf32Bytes
    && bytes.length % 8 === 0, 'E_CF32_BYTES', 'bounded Buffer of complete I-f32LE,Q-f32LE pairs required');
  const opt = quantizerOptions(options);
  // Copy before inspecting; this API does not accept SharedArrayBuffer storage.
  requireValue(!(bytes.buffer instanceof SharedArrayBuffer), 'E_SHARED', 'shared byte storage rejected');
  const input = Buffer.from(bytes), samples = input.length / 8;
  const cs8 = Buffer.alloc(samples * 2);
  const reconstructed = opt.reconstruct ? Buffer.alloc(input.length) : null;
  let peak = 0, componentPeak = 0, qMin = 127, qMax = -128;
  let zeroComplex = 0, nonzeroBytes = 0, squaredError = 0, maxError = 0;
  for (let sample = 0; sample < samples; sample++) {
    const i = input.readFloatLE(sample * 8), q = input.readFloatLE(sample * 8 + 4);
    requireValue(Number.isFinite(i) && Number.isFinite(q), 'E_CF32_NONFINITE', `sample ${sample}`);
    const magnitude = Math.hypot(i, q);
    requireValue(magnitude <= LIMITS.declaredComplexPeak + LIMITS.peakTolerance,
      'E_CF32_PEAK', `sample ${sample} exceeds declared own normalization envelope`);
    peak = Math.max(peak, magnitude);
    if (i === 0 && q === 0) zeroComplex++;
    for (const [part, value] of [[0, i], [1, q]]) {
      componentPeak = Math.max(componentPeak, Math.abs(value));
      const scaled = value * opt.scale;
      requireValue(scaled >= opt.lower && scaled <= opt.upper, 'E_OVERLOAD', `sample ${sample}, component ${part}`);
      const integer = roundNearestTiesEven(scaled);
      requireValue(integer >= opt.lower && integer <= opt.upper, 'E_OVERLOAD', 'rounded component exceeds reserve');
      cs8.writeInt8(integer, sample * 2 + part);
      qMin = Math.min(qMin, integer); qMax = Math.max(qMax, integer);
      if (integer !== 0) nonzeroBytes++;
      const restored = Math.fround(integer / opt.scale);
      if (reconstructed) reconstructed.writeFloatLE(restored, sample * 8 + part * 4);
      const error = Math.abs(restored - value);
      maxError = Math.max(maxError, error); squaredError += error * error;
    }
  }
  return { cs8, reconstructed, statistics: {
    samples, input_bytes: input.length, output_bytes: cs8.length,
    scale: opt.scale, scale_unit: 'integer counts per normalized float component',
    headroom_counts_requested: opt.headroomCounts,
    allowed_integer_min: opt.lower, allowed_integer_max: opt.upper,
    declared_input_complex_peak: LIMITS.declaredComplexPeak,
    declared_peak_tolerance: LIMITS.peakTolerance,
    input_complex_peak: peak, input_component_abs_peak: componentPeak,
    integer_min: qMin, integer_max: qMax,
    actual_lower_reserve_counts: qMin + 128, actual_upper_reserve_counts: 127 - qMax,
    all_output_bytes_zero: nonzeroBytes === 0, input_zero_complex_samples: zeroComplex,
    rounding: 'nearest, exact ties to even', saturation_performed: false, clipping: false,
    component_error_vs_float32_reconstruction_max: maxError,
    component_error_vs_float32_reconstruction_rms: Math.sqrt(squaredError / (samples * 2))
  } };
}

function checkOwnPadding(input, manifest) {
  const n = input.length / 8;
  for (let s = 0; s < n; s++) {
    if (s >= manifest.front_zeros && s < n - manifest.tail_zeros) continue;
    requireValue(input.readFloatLE(s * 8) === 0 && input.readFloatLE(s * 8 + 4) === 0,
      'E_PADDING', `declared zero padding differs at ${s}`);
  }
}

// An intentionally narrow exclusive-file writer also used by own FS tests.
// It creates a NEW fixed-root run directory. Failure never removes evidence;
// the manifest is written last. There is no multi-file atomic-commit promise.
export function writeNewRunFiles(runName, result, manifest) {
  ownRunName(runName);
  requireValue(result && Buffer.isBuffer(result.cs8) && result.cs8.length > 0
    && result.cs8.length <= LIMITS.cf32Bytes / 4 && result.cs8.length % 2 === 0,
  'E_OUTPUT', 'bounded interleaved byte output required');
  requireValue(result.reconstructed === null || (Buffer.isBuffer(result.reconstructed)
    && result.reconstructed.length === result.cs8.length * 4), 'E_OUTPUT', 'reconstruction size');
  const manifestBytes = Buffer.from(JSON.stringify(manifest, null, 2) + '\n');
  requireValue(manifestBytes.length <= LIMITS.manifestBytes, 'E_OUTPUT', 'manifest budget');
  noLinks(HERE);
  if (!fs.existsSync(OUTPUT_ROOT)) fs.mkdirSync(OUTPUT_ROOT);
  noLinks(OUTPUT_ROOT);
  const directory = path.join(OUTPUT_ROOT, runName);
  fs.mkdirSync(directory); // EEXIST is deliberately fatal, even for an empty dir.
  fs.writeFileSync(path.join(directory, 'synthetic-10MHz.cs8'), result.cs8, { flag: 'wx' });
  if (result.reconstructed) fs.writeFileSync(path.join(directory, 'reconstructed.cf32le'), result.reconstructed, { flag: 'wx' });
  fs.writeFileSync(path.join(directory, 'manifest.json'), manifestBytes, { flag: 'wx' });
  return directory;
}

export function convertOwnExport({ inputManifest, manifestSha256, scale, headroomCounts, runName, reconstruct = false }) {
  ownRunName(runName);
  quantizerOptions({ scale, headroomCounts, reconstruct });
  requireValue(typeof manifestSha256 === 'string' && SHA.test(manifestSha256), 'E_MANIFEST_PIN', 'explicit lowercase SHA256 required');
  const manifestPath = projectPath(inputManifest);
  requireValue(path.basename(manifestPath) === 'manifest.json'
    && path.dirname(path.dirname(manifestPath)) === PRODUCER_ROOT,
  'E_PRODUCER_PATH', 'only phy-generator/generated/RUN/manifest.json');
  ownRunName(path.basename(path.dirname(manifestPath)));
  const manifestBytes = regularRead(manifestPath, LIMITS.manifestBytes);
  requireValue(sha256(manifestBytes) === manifestSha256, 'E_MANIFEST_PIN', 'manifest SHA256 differs');
  let m;
  try { m = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(manifestBytes)); }
  catch { fail('E_MANIFEST_JSON', 'strict UTF8 JSON required'); }
  const binding = validateOwnManifest(m);
  const inputPath = path.join(path.dirname(manifestPath), 'synthetic-10MHz.sigmf-data');
  const input = regularRead(inputPath, LIMITS.cf32Bytes);
  requireValue(input.length === binding.bytes && sha256(input) === binding.IQ_sha256,
    'E_IQ_PIN', 'fixed sibling IQ length/SHA256 differs');
  checkOwnPadding(input, m);
  const result = quantizeCF32LE(input, { scale, headroomCounts, reconstruct });
  requireValue(result.statistics.input_complex_peak > 0, 'E_EMPTY_WAVEFORM', 'own finite waveform must be nonzero');
  const out = {
    schema: 'notfunk-own-finite-iq-cs8-v2', status: 'FILE_CONVERSION_ONLY_DECODER_COMPARISON_PENDING',
    software_only: true, hardware_used: false, RF_transmitted: false,
    converter_source_sha256: sha256(regularRead(fileURLToPath(import.meta.url), 65536)),
    input: { manifest: relative(manifestPath), manifest_sha256: manifestSha256,
      IQ_file: relative(inputPath), IQ_sha256: binding.IQ_sha256, IQ_bytes: input.length,
      exporter_revision: 6, profile: binding.profile, PSDU_bytes_declared: binding.PSDU_bytes,
      PSDU_sha256_declared: binding.PSDU_sha256, FCS_processing_by_converter: 'none; opaque waveform only' },
    output: { file: 'synthetic-10MHz.cs8', datatype: 'interleaved signed int8 I,Q, two complement, no header',
      samples: result.statistics.samples, bytes: result.cs8.length, sha256: sha256(result.cs8),
      sample_rate_declared: binding.sample_rate, sample_rate_physically_measured: false },
    reconstruction: result.reconstructed ? { file: 'reconstructed.cf32le', datatype: 'cf32_le',
      formula: 'float32(signed_component / scale), I then Q', bytes: result.reconstructed.length,
      sha256: sha256(result.reconstructed) } : null,
    quantization: result.statistics, decoder_comparison_performed: false,
    RF_frequency_power_calibration_or_TXsafe_proved: false,
    boundaries: ['Manifest and IQ SHA bind caller-selected own producer bytes, not authentication or a DSP-run attestation.',
      'No FCS repair/append/check, resampling, gain calibration, SDR/device/process/network access.',
      'Integer headroom is a numeric reserve, not a power/dBm limit or RF safety evidence.',
      'Trusted project filesystem; link checks do not provide a hostile-concurrent-filesystem sandbox.',
      'New run directory and exclusive files; partial failure is retained, manifest is written last.']
  };
  const outputDirectory = writeNewRunFiles(runName, result, out);
  return { outputDirectory: relative(outputDirectory), manifest: out };
}

export function parseArgs(argv) {
  const options = {}, fields = { '--input-manifest': 'inputManifest', '--manifest-sha256': 'manifestSha256',
    '--scale': 'scale', '--headroom-counts': 'headroomCounts', '--run-name': 'runName' };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--reconstruct') {
      requireValue(!Object.hasOwn(options, 'reconstruct'), 'E_ARGS', 'duplicate --reconstruct');
      options.reconstruct = true; continue;
    }
    requireValue(Object.hasOwn(fields, arg) && i + 1 < argv.length, 'E_ARGS', `unknown or missing argument ${arg}`);
    const key = fields[arg];
    requireValue(!Object.hasOwn(options, key), 'E_ARGS', `duplicate ${arg}`);
    const value = argv[++i];
    if (key === 'scale') {
      requireValue(/^(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)$/.test(value), 'E_ARGS', 'scale is an explicit decimal');
      options[key] = Number(value);
    } else if (key === 'headroomCounts') {
      requireValue(/^[0-9]+$/.test(value), 'E_ARGS', 'headroom-counts is an explicit integer');
      options[key] = Number(value);
    } else options[key] = value;
  }
  for (const key of Object.values(fields)) requireValue(Object.hasOwn(options, key), 'E_ARGS', `required ${key}`);
  return options;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = convertOwnExport(parseArgs(process.argv.slice(2)));
    console.log(JSON.stringify({ status: result.manifest.status, output_directory: result.outputDirectory,
      samples: result.manifest.output.samples, bytes: result.manifest.output.bytes,
      CS8_sha256: result.manifest.output.sha256, reconstruction: result.manifest.reconstruction }));
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
