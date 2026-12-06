/* Eigene, begrenzte Offline-Pruefung. Keine Originalfunktion auf dem AP aufrufen.
 * Aufruf: node check_rx_pool_cache_3_273.mjs ORIGINAL_PPC OUTPUT_JSON
 * Originalbytes werden nur lokal gelesen und nicht in den Beleg geschrieben.
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {Memory, PPC32} from './ppc32_integer_model.mjs';

const [originalPath, outputPath] = process.argv.slice(2);
if (!originalPath || !outputPath || process.argv.length !== 4)
  throw Error('Erwartet: ORIGINAL_PPC OUTPUT_JSON');
if (fs.existsSync(outputPath)) throw Error('Bestehenden Beleg nicht ueberschreiben');
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const original = fs.readFileSync(originalPath);
const expected = 'ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db';
if (sha(original) !== expected) throw Error('Unbekanntes Original');
const anchors = new Map([
  [0x924a78, 0x807e1058], [0x924a7c, 0x4bcf9595],
  [0x61e054, 0x83dd016c], [0x61d140, 0x839f00b0],
  [0x61d3c0, 0xa93f001c], [0x61d3c4, 0x2f890001],
  [0x61d51c, 0xa81f001c], [0x61d528, 0x7fe3fb78], [0x61d52c, 0x4bfffbe9],
  [0x61d254, 0x801c0140], [0x61d258, 0x813c0138], [0x61d260, 0x409c0088],
  [0x61d264, 0xa13f001c], [0x61d294, 0xb13f001c],
  [0x61d298, 0x813c0140], [0x61d29c, 0x817c0134],
  [0x61d2a8, 0x7fe9592e], [0x61d2ac, 0x901c0140],
  [0x61d2ec, 0x839c0014], [0x61d2f8, 0x4e800421],
  [0x61e164, 0x396bffff], [0x61e168, 0x917e0140],
  [0x61e170, 0x815e0134], [0x61e178, 0x801e0018],
  [0x61e184, 0x7feb502e], [0x61e18c, 0x4e800421],
  [0x61e0a4, 0x816a0020], [0x61e0b4, 0x900a0024],
  [0x61e100, 0x800a0020], [0x61e108, 0x900a0024],
  [0x9249cc, 0xa349fd50], [0x924a08, 0x813f0020],
  [0x924a0c, 0x801e4be0], [0x924a18, 0x39290064],
  [0x924a1c, 0x913f0024], [0x924a20, 0x913d0008],
  [0x8ee038, 0x7f03c378], [0x8ee044, 0x4e800421],
  [0x8ee048, 0x7f03c378], [0x8ee04c, 0x4bd2f331],
  [0x302d80, 0xa13b001c], [0x302d90, 0xb13b001c],
]);
for (const [at, word] of anchors)
  if (original.readUInt32BE(at) !== word) throw Error('Abweichender Anker ' + at.toString(16));

const blocks = {
  cache_capacity_guard: [0x61d254, 0x61d264],
  cache_push: [0x61d264, 0x61d2b0],
  cache_pop_before_callback: [0x61e160, 0x61e18c],
  refcount_equals_one_guard: [0x61d3c0, 0x61d3cc],
  RX_data_address: [0x924a08, 0x924a24],
};
let checks = 0, totalSteps = 0;
function check(ok, message) { checks++; if (!ok) throw Error(message); }
function execute(cpu, start, stops) {
  cpu.pc = start;
  const initial = cpu.steps;
  while (!stops.includes(cpu.pc)) {
    if (cpu.steps - initial >= 80) throw Error('Blockgrenze nicht erreicht');
    cpu.step();
  }
  const steps = cpu.steps - initial;
  totalSteps += steps;
  return steps;
}
const P = 0x60000000, P2 = P + 0x800, pool = 0x61000000;
const array = 0x62000000, H = 0x63000000, T = 0x64000000;
const callback = 0x65000000; // Absichtlich nicht gemappt oder ausgefuehrt.
function fixture(count) {
  const m = new Memory();
  for (const [name, [start, end]] of Object.entries(blocks))
    m.map(name, start, end - start, 'rx', original.subarray(start, end));
  m.map('synthetic-packets', P, 0x1000, 'rw');
  m.map('synthetic-pool', pool, 0x200, 'rw');
  m.map('synthetic-cache-array', array, 1024, 'rw');
  m.map('synthetic-radio-state', H, 0x5000, 'rw');
  m.map('synthetic-tracking', T, 16, 'rw');
  m.write32(pool + 0x134, array); m.write32(pool + 0x138, 256);
  m.write32(pool + 0x140, count); m.write32(pool + 0x18, callback);
  for (let i = 0; i < count; i++) m.write32(array + 4*i, 0x50000000 + i*0x800);
  for (const p of [P, P2]) {
    m.write16(p + 0x1c, 1); m.write32(p + 0x20, 0x53001000);
    m.write32(p + 0x24, 0x12345678); m.write32(p + 0xb0, pool);
  }
  const cpu = new PPC32(m); cpu.r[28] = pool; cpu.r[31] = P;
  return {m, cpu};
}
function push(f, p) {
  f.cpu.r[28] = pool; f.cpu.r[31] = p;
  return execute(f.cpu, blocks.cache_push[0], [blocks.cache_push[1]]);
}
function pop(f) {
  f.cpu.r[30] = pool; f.cpu.r[11] = f.m.read32(pool + 0x140);
  const steps = execute(f.cpu, blocks.cache_pop_before_callback[0], [blocks.cache_pop_before_callback[1]]);
  check(f.cpu.ctr === callback, 'Indirektes Callbackziel fehlt');
  check(f.cpu.r[3] === f.cpu.r[31], 'Callbackargument ist nicht das Paket');
  return {packet: f.cpu.r[3], steps};
}
const roundtrips = [];
for (const count of [0, 1, 127, 255]) {
  const f = fixture(count), before = Buffer.from(f.m.readBytes(array, count*4 || 1));
  const pushSteps = push(f, P);
  check(f.m.read16(P + 0x1c) === 0, 'Cachepfad muss 1 auf 0 abgeben');
  check(f.m.read32(pool + 0x140) === count + 1, 'Cacheanzahl nicht erhoeht');
  check(f.m.read32(array + count*4) === P, 'Paket nicht am Cacheende');
  if (count) check(Buffer.from(f.m.readBytes(array, count*4)).equals(before), 'Alter Cacheinhalt veraendert');
  const result = pop(f);
  check(result.packet === P && f.m.read32(pool + 0x140) === count, 'LIFO-Rueckgabe abweichend');
  check(f.m.read16(P + 0x1c) === 0, 'Vor Callback ist Referenz noch nicht erhoeht');
  check(f.m.read32(P + 0x20) === 0x53001000 && f.m.read32(P + 0x24) === 0x12345678,
        'Direkte Cachebloecke veraendern Datenbasis/-cursor');
  check(f.m.read32(array + count*4) === P, 'Pop loescht den alten Arrayeintrag nicht');
  check(f.m.misalignedCount === 0, 'Ungerader Modellzugriff');
  roundtrips.push({initial_cache_count: count, final_cache_count: count,
    reference_before_push: 1, reference_before_callback: 0,
    push_steps: pushSteps, pop_steps: result.steps,
    callback_executed: false, stale_array_entry_retained: true});
}
const guards = [];
for (const count of [0, 255, 256, 257]) {
  const f = fixture(0); f.m.write32(pool + 0x140, count);
  execute(f.cpu, blocks.cache_capacity_guard[0], [0x61d264, 0x61d2e8]);
  check((f.cpu.pc === 0x61d264) === (count < 256), 'Cachekapazitaetspruefung');
  check(f.m.read32(pool + 0x140) === count, 'Guard mutiert Cacheanzahl');
  guards.push({count, capacity: 256, cache_path: f.cpu.pc === 0x61d264});
}
const references = [];
for (const reference of [0, 1, 2, 0x7fff, 0x8000, 0xffff]) {
  const f = fixture(0); f.m.write16(P + 0x1c, reference);
  execute(f.cpu, blocks.refcount_equals_one_guard[0], [0x61d3cc, 0x61d470]);
  check((f.cpu.pc === 0x61d470) === (reference === 1), 'Referenzpruefung abweichend');
  references.push({reference_bits: reference, equals_one_path: f.cpu.pc === 0x61d470});
}
const f = fixture(0); push(f, P); push(f, P2);
check(pop(f).packet === P2 && pop(f).packet === P, 'Zwei Pakete nicht in LIFO-Reihenfolge');
check(f.m.read32(pool + 0x140) === 0 && !f.m.misalignedCount, 'LIFO-Endzustand');
const addresses = [];
for (const [base, headroom, radioOffset] of [[0x53001000, 0, 0], [0x53001000, 32, 64], [0xffff0000, 65535, 512]]) {
  const f = fixture(0); f.m.write32(P + 0x20, base); f.m.write32(H + 0x4be0, radioOffset);
  f.cpu.r[31] = P; f.cpu.r[30] = H; f.cpu.r[29] = T; f.cpu.r[26] = headroom;
  const steps = execute(f.cpu, blocks.RX_data_address[0], [blocks.RX_data_address[1]]);
  const expectedD = (base + headroom + radioOffset + 0x64) >>> 0;
  check(f.m.read32(P + 0x24) === expectedD && f.m.read32(T + 8) === expectedD, 'RX-Datenformel');
  check(f.m.read32(P + 0x20) === base && f.m.misalignedCount === 0, 'Basis/Ausrichtung veraendert');
  addresses.push({synthetic_packet_base: base, synthetic_headroom: headroom, synthetic_H_4be0: radioOffset,
    computed_D_modulo_2_32: expectedD, instruction_steps: steps, numeric_D_dereferenced: false});
}
const result = {
  ok: true, created_utc: new Date().toISOString(), milestone: '3.273-Arbeitsbefund',
  evidence_kind: 'Statische Anker und begrenzte originale PPC-Bloecke im eigenen sequenziellen Ganzzahlmodell',
  original_host_sha256: expected, original_bytes_exported: false,
  anchors: [...anchors].map(([FILE, word]) => ({FILE: '0x' + FILE.toString(16), word: word.toString(16).padStart(8, '0')})),
  blocks: Object.fromEntries(Object.entries(blocks).map(([name, [start, end]]) => [name,
    {FILE_begin: '0x' + start.toString(16), FILE_end_exclusive: '0x' + end.toString(16),
      sha256: sha(original.subarray(start, end))}])),
  checks, instruction_steps: totalSteps, roundtrips, capacity_guards: guards,
  reference_guards: references, two_packet_LIFO_passed: true, RX_address_cases: addresses,
  model_source_sha256: sha(fs.readFileSync(fileURLToPath(import.meta.url))),
  integer_engine_sha256: sha(fs.readFileSync(new URL('./ppc32_integer_model.mjs', import.meta.url))),
  cache_pool_for_allocation: '[[H+0x1058]+0x16c]', cache_pool_for_release: '[P+0xb0]',
  allocation_release_pool_identity_proven: false,
  RX_data_expression: 'D=([P+0x20]+u16[VA0404fd50]+[H+0x4be0]+0x64) modulo 2^32',
  allocation_callback: '[Pool+0x18], r3=P; Lauf endet unmittelbar vor BCTRL bei FILE61e18c',
  release_fallback_callback: '[Pool+0x14], r3=Pool,r4=P; nur statisch belegt',
  callback_target_or_side_effects_bound: false, hardware_access: false,
  new_AP_execution: false, DMA_or_RF_configuration: false, independent_review_completed: false,
  safe_live_capture_proven: false,
  limits: [
    'Synthetische RAM-Zustaende, keine unabhaengige CPU-Emulation und keine IRQ-/Cache-/DMA-Semantik.',
    'Push beginnt nach Kapazitaets-/Flags-/Hookpruefungen und setzt Referenz1 voraus; keine vollstaendige Freigabefunktion.',
    'Pop beginnt nach Pool-/Flags-/Countpruefungen und setzt Count>0 voraus; Ende vor dem indirekten Callback.',
    'Die direkte Gleichheit des Allokations- und Freigabepools ist noch nicht bewiesen.',
    'Die Nullreferenz vor dem Callback erlaubt keine Aussage ueber den Zustand nach dessen Ausfuehrung.',
    'D wird im RX-Publishpfad neu aus P+20 und zwei Offsets gebildet; numerische Rechnung ist keine gueltige Speicherfreigabe.',
    'Der Wrapfall zeigt nur 32Bit-Arithmetik; keine Erlaubnis, die resultierende Adresse auf Hardware zu lesen.',
    'Der separate indirekte Verarbeitungsaufruf FILE8ee044 vor61d37c ist kein nachgewiesener sicherer Kopierhook.',
  ],
};
fs.writeFileSync(outputPath, JSON.stringify(result, null, 2) + '\n', {flag: 'wx'});
console.log(JSON.stringify({ok: true, anchors: anchors.size, checks, PPC_steps: totalSteps,
  roundtrips: roundtrips.length, callback_executed: false, hardware: false}));
