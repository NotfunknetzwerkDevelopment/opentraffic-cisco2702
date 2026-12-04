/* Own bounded sequential integer instruction model. Not an independently
 * validated CPU emulator. No OS, hardware, MMIO, cache or IRQ semantics.
 */
export const hex = value => `0x${(value >>> 0).toString(16).padStart(8, '0')}`;
const U32 = 0x100000000;
const signed16 = value => (value << 16) >> 16;
const masks = new Uint32Array(1024);
for (let begin = 0; begin < 32; begin++) for (let end = 0; end < 32; end++) {
  let mask = 0;
  for (let bit = 0; bit < 32; bit++) if (begin <= end ? bit >= begin && bit <= end : bit >= begin || bit <= end)
    mask |= 1 << (31 - bit);
  masks[begin * 32 + end] = mask >>> 0;
}
const rotate = (value, count) => count ? ((value << count) | (value >>> (32 - count))) >>> 0 : value >>> 0;
export function multiplyHighUnsigned(a, b) {
  const a0 = a & 65535, b0 = b & 65535, a1 = a >>> 16, b1 = b >>> 16;
  const middle = Math.floor((a0 * b0) / 65536) + a1 * b0 + a0 * b1;
  return (a1 * b1 + Math.floor(middle / 65536)) >>> 0;
}

export class Memory {
  constructor() { this.regions = []; this.last = null; this.reservation = null; this.misalignedCount = 0; this.misalignedSamples = []; }
  map(name, base, length, permissions, initial = null) {
    if (!Number.isSafeInteger(base) || !Number.isSafeInteger(length) || base < 0 || length <= 0 || base + length > U32)
      throw Error('Invalid model map extent');
    if (this.regions.some(r => base < r.end && r.base < base + length)) throw Error('Overlapping model maps');
    const bytes = new Uint8Array(length);
    if (initial) { if (initial.length > length) throw Error('Initial map bytes too long'); bytes.set(initial); }
    const region = { name, base, end: base + length, bytes, view: new DataView(bytes.buffer), permissions };
    this.regions.push(region); return region;
  }
  locate(address, width, permission, alignment = width) {
    address >>>= 0;
    if (alignment > 1 && address % alignment) throw Error(`Unaligned ${permission}${width} at ${hex(address)}`);
    let region = this.last;
    if (!region || address < region.base || address + width > region.end)
      region = this.regions.find(r => address >= r.base && address + width <= r.end);
    if (!region || !region.permissions.includes(permission)) throw Error(`Unmapped/forbidden ${permission}${width} at ${hex(address)}`);
    this.last = region; return [region, address - region.base];
  }
  noteMisaligned(address, width, operation) {
    if (address % width) {
      this.misalignedCount++;
      if (this.misalignedSamples.length < 32) this.misalignedSamples.push({address: hex(address), width, operation, PC: hex(this.currentPC || 0)});
    }
  }
  read8(address) { const [r, at] = this.locate(address, 1, 'r'); return r.bytes[at]; }
  read16(address) { const [r, at] = this.locate(address, 2, 'r', 1); this.noteMisaligned(address >>> 0, 2, 'r'); return r.view.getUint16(at, false); }
  read32(address) { const [r, at] = this.locate(address, 4, 'r', 1); this.noteMisaligned(address >>> 0, 4, 'r'); return r.view.getUint32(at, false); }
  read32le(address) { const [r, at] = this.locate(address, 4, 'r', 1); this.noteMisaligned(address >>> 0, 4, 'r'); return r.view.getUint32(at, true); }
  fetch(address) {
    if (address % 4) throw Error('Unaligned instruction fetch');
    let region = this.exec;
    if (!region || address < region.base || address + 4 > region.end) {
      [region] = this.locate(address, 4, 'x'); this.exec = region;
    }
    return region.view.getUint32(address - region.base, false);
  }
  changed(address, width) {
    if (this.reservation !== null && address < this.reservation.granule + 32 && this.reservation.granule < address + width)
      this.reservation = null;
  }
  write8(address, value) { const [r, at] = this.locate(address, 1, 'w'); r.bytes[at] = value; this.changed(address >>> 0, 1); }
  write16(address, value) { const [r, at] = this.locate(address, 2, 'w', 1); this.noteMisaligned(address >>> 0, 2, 'w'); r.view.setUint16(at, value, false); this.changed(address >>> 0, 2); }
  write32(address, value) { const [r, at] = this.locate(address, 4, 'w', 1); this.noteMisaligned(address >>> 0, 4, 'w'); r.view.setUint32(at, value, false); this.changed(address >>> 0, 4); }
  writeBytes(address, bytes) {
    const [r, at] = this.locate(address, bytes.length, 'w', 1); r.bytes.set(bytes, at); this.changed(address >>> 0, bytes.length);
  }
  readBytes(address, length) { const [r, at] = this.locate(address, length, 'r', 1); return r.bytes.slice(at, at + length); }
}

export class PPC32 {
  constructor(memory) {
    this.memory = memory; this.r = new Uint32Array(32); this.pc = 0; this.lr = 0; this.ctr = 0;
    this.cr = 0; this.xer = 0; this.services = new Map(); this.counts = new Uint32Array(65536); this.steps = 0;
    this.minimumSP = U32; this.tracePC = new Uint32Array(12); this.traceWords = new Uint32Array(12);
    this.traceCursor = 0; this.traceCount = 0; this.progress = null;
  }
  trace() {
    return Array.from({length: this.traceCount}, (_, index) => {
      const at = (this.traceCursor - this.traceCount + index + 12) % 12;
      return {pc: hex(this.tracePC[at]), word: hex(this.traceWords[at])};
    });
  }
  opcodeCounts() {
    const rows = {};
    for (let index = 0; index < this.counts.length; index++) if (this.counts[index]) {
      const op = index >>> 10, xo = index & 1023;
      rows[`${op}${op === 19 || op === 31 ? ':' + xo : ''}`] = this.counts[index];
    }
    return rows;
  }
  bit(index) { return (this.cr >>> (31 - index)) & 1; }
  setBit(index, value) { const mask = 1 << (31 - index); this.cr = ((this.cr & ~mask) | (value ? mask : 0)) >>> 0; }
  field(index, value) {
    const shift = 28 - index * 4, mask = 15 << shift;
    this.cr = ((this.cr & ~mask) | ((value & 15) << shift)) >>> 0;
  }
  compare(field, left, right, signed) {
    if (signed) { left |= 0; right |= 0; }
    this.field(field, (left < right ? 8 : left > right ? 4 : 2) | (this.xer >>> 31));
  }
  record(value) { this.compare(0, value, 0, true); }
  carry(a, b, c = 0) {
    const total = (a >>> 0) + (b >>> 0) + c;
    this.xer = ((this.xer & ~0x20000000) | (total >= U32 ? 0x20000000 : 0)) >>> 0;
    return total >>> 0;
  }
  branchOK(bo, bi, allowCTR = true) {
    let countOK = true;
    if (!(bo & 4)) {
      if (!allowCTR) throw Error('Reserved CTR-decrement in bcctr');
      this.ctr = (this.ctr - 1) >>> 0;
      countOK = (this.ctr !== 0) !== Boolean(bo & 2);
    }
    return countOK && (Boolean(bo & 16) || this.bit(bi) === ((bo & 8) ? 1 : 0));
  }
  step() {
    const pc = this.pc, word = this.memory.fetch(pc); this.memory.currentPC = pc;
    const op = word >>> 26, rd = (word >>> 21) & 31, ra = (word >>> 16) & 31, rb = (word >>> 11) & 31;
    const immediate = word & 65535, simm = signed16(immediate), xo = (word >>> 1) & 1023;
    const r = this.r, m = this.memory, base = ra ? r[ra] : 0;
    let next = (pc + 4) >>> 0, value, address, update, ca;
    this.counts[(op << 10) | (op === 19 || op === 31 ? xo : 0)]++;
    this.tracePC[this.traceCursor] = pc; this.traceWords[this.traceCursor] = word;
    this.traceCursor = (this.traceCursor + 1) % 12; this.traceCount = Math.min(12, this.traceCount + 1);
    switch (op) {
      case 7: r[rd] = Math.imul(r[ra], simm); break;
      case 8: r[rd] = this.carry((~r[ra]) >>> 0, simm >>> 0, 1); break;
      case 10: case 11:
        if (word & 0x200000) throw Error('64-bit immediate compare rejected');
        this.compare((word >>> 23) & 7, r[ra], op === 11 ? simm : immediate, op === 11); break;
      case 12: case 13:
        r[rd] = this.carry(r[ra], simm >>> 0); if (op === 13) this.record(r[rd]); break;
      case 14: r[rd] = base + simm; break;
      case 15: r[rd] = base + simm * 65536; break;
      case 16: {
        const taken = this.branchOK(rd, ra), delta = (word << 16) >> 16 & ~3;
        if (word & 1) this.lr = next;
        if (taken) next = ((word & 2) ? delta : pc + delta) >>> 0;
        break;
      }
      case 18: {
        const delta = (word << 6) >> 6 & ~3;
        if (word & 1) this.lr = next;
        next = ((word & 2) ? delta : pc + delta) >>> 0; break;
      }
      case 19:
        if (xo === 16 || xo === 528) {
          const destination = (xo === 16 ? this.lr : this.ctr) & ~3;
          const taken = this.branchOK(rd, ra, xo !== 528);
          if (word & 1) this.lr = next;
          if (taken) next = destination >>> 0;
        } else if (xo === 150) {
          // ISYNC is a no-op only in this sequential, coherent instruction model.
        } else if (xo === 0) {
          this.field((word >>> 23) & 7, (this.cr >>> (28 - ((word >>> 18) & 7) * 4)) & 15);
        } else {
          const a = this.bit(ra), b = this.bit(rb);
          switch (xo) {
            case 33: value = !(a | b); break; case 129: value = a & !b; break;
            case 193: value = a ^ b; break; case 225: value = !(a & b); break;
            case 257: value = a & b; break; case 289: value = !(a ^ b); break;
            case 417: value = a | !b; break; case 449: value = a | b; break;
            default: throw Error(`Unsupported opcode19:${xo}`);
          }
          this.setBit(rd, value);
        }
        break;
      case 20: case 21: case 23: {
        const shift = op === 23 ? r[rb] & 31 : rb, mb = (word >>> 6) & 31, me = (word >>> 1) & 31;
        const mask = masks[mb * 32 + me], rotated = rotate(r[rd], shift);
        r[ra] = op === 20 ? ((r[ra] & ~mask) | (rotated & mask)) : rotated & mask;
        if (word & 1) this.record(r[ra]); break;
      }
      case 24: r[ra] = r[rd] | immediate; break;
      case 25: r[ra] = r[rd] | immediate << 16; break;
      case 26: r[ra] = r[rd] ^ immediate; break;
      case 27: r[ra] = r[rd] ^ immediate << 16; break;
      case 28: r[ra] = r[rd] & immediate; this.record(r[ra]); break;
      case 29: r[ra] = r[rd] & immediate << 16; this.record(r[ra]); break;
      case 32: case 33: case 34: case 35: case 40: case 41: case 42: case 43:
        address = (base + simm) >>> 0;
        if (op === 32 || op === 33) value = m.read32(address);
        else if (op === 34 || op === 35) value = m.read8(address);
        else { value = m.read16(address); if (op === 42 || op === 43) value = signed16(value); }
        r[rd] = value; if (op & 1) { if (!ra || ra === rd) throw Error('Invalid load-update form'); r[ra] = address; } break;
      case 36: case 37: case 38: case 39: case 44: case 45:
        address = (base + simm) >>> 0;
        value = r[rd];
        if (op === 36 || op === 37) m.write32(address, value);
        else if (op === 38 || op === 39) m.write8(address, value);
        else m.write16(address, value);
        if (op & 1) { if (!ra) throw Error('Invalid store-update form'); r[ra] = address; } break;
      case 46: case 47:
        address = (base + simm) >>> 0;
        if (address % 4) throw Error('Unaligned multiple-word access');
        for (let reg = rd; reg < 32; reg++, address = (address + 4) >>> 0)
          if (op === 46) r[reg] = m.read32(address); else m.write32(address, r[reg]);
        break;
      case 31:
        switch (xo) {
          case 0: case 32:
            if (word & 0x200000) throw Error('64-bit register compare rejected');
            this.compare((word >>> 23) & 7, r[ra], r[rb], xo === 0); break;
          case 8: r[rd] = this.carry((~r[ra]) >>> 0, r[rb], 1); if (word & 1) this.record(r[rd]); break;
          case 10: r[rd] = this.carry(r[ra], r[rb]); if (word & 1) this.record(r[rd]); break;
          case 11: r[rd] = multiplyHighUnsigned(r[ra], r[rb]); if (word & 1) this.record(r[rd]); break;
          case 19: r[rd] = this.cr; break;
          case 20:
            if (word & 1) throw Error('Invalid lwarx Rc bit');
            address = (base + r[rb]) >>> 0; if (address % 4) throw Error('Unaligned LWARX'); r[rd] = m.read32(address); m.reservation = {address, granule: (address & ~31) >>> 0}; break;
          case 23: case 55: case 87: case 119: case 279: case 311: case 343: case 375:
            address = (base + r[rb]) >>> 0;
            if (xo === 23 || xo === 55) value = m.read32(address);
            else if (xo === 87 || xo === 119) value = m.read8(address);
            else { value = m.read16(address); if (xo === 343 || xo === 375) value = signed16(value); }
            r[rd] = value;
            update = xo === 55 || xo === 119 || xo === 311 || xo === 375;
            if (update) { if (!ra || rd === ra) throw Error('Invalid indexed load update'); r[ra] = address; } break;
          case 24: value = r[rb] & 63; r[ra] = value >= 32 ? 0 : r[rd] << value; if (word & 1) this.record(r[ra]); break;
          case 26: r[ra] = Math.clz32(r[rd]); if (word & 1) this.record(r[ra]); break;
          case 28: r[ra] = r[rd] & r[rb]; if (word & 1) this.record(r[ra]); break;
          case 40: r[rd] = r[rb] - r[ra]; if (word & 1) this.record(r[rd]); break;
          case 60: r[ra] = r[rd] & ~r[rb]; if (word & 1) this.record(r[ra]); break;
          case 75:
            r[rd] = multiplyHighUnsigned(r[ra], r[rb]) - ((r[ra] | 0) < 0 ? r[rb] : 0) - ((r[rb] | 0) < 0 ? r[ra] : 0);
            if (word & 1) this.record(r[rd]); break;
          case 104: r[rd] = -r[ra]; if (word & 1) this.record(r[rd]); break;
          case 124: r[ra] = ~(r[rd] | r[rb]); if (word & 1) this.record(r[ra]); break;
          case 136: ca = (this.xer >>> 29) & 1; r[rd] = this.carry((~r[ra]) >>> 0, r[rb], ca); if (word & 1) this.record(r[rd]); break;
          case 138: ca = (this.xer >>> 29) & 1; r[rd] = this.carry(r[ra], r[rb], ca); if (word & 1) this.record(r[rd]); break;
          case 144:
            for (let field = 0, fxm = (word >>> 12) & 255; field < 8; field++)
              if (fxm & (1 << (7 - field))) this.field(field, (r[rd] >>> (28 - field * 4)) & 15);
            break;
          case 150:
            if (!(word & 1)) throw Error('Invalid stwcx without Rc');
            address = (base + r[rb]) >>> 0; if (address % 4) throw Error('Unaligned STWCX'); value = m.reservation !== null && m.reservation.address === address;
            m.reservation = null; if (value) m.write32(address, r[rd]);
            this.field(0, (value ? 2 : 0) | (this.xer >>> 31)); break;
          case 151: case 183: case 215: case 247: case 407: case 439:
            address = (base + r[rb]) >>> 0; value = r[rd];
            if (xo === 151 || xo === 183) m.write32(address, value);
            else if (xo === 215 || xo === 247) m.write8(address, value);
            else m.write16(address, value);
            if (xo === 183 || xo === 247 || xo === 439) { if (!ra) throw Error('Invalid indexed store update'); r[ra] = address; } break;
          case 200: ca = (this.xer >>> 29) & 1; r[rd] = this.carry((~r[ra]) >>> 0, 0, ca); if (word & 1) this.record(r[rd]); break;
          case 202: ca = (this.xer >>> 29) & 1; r[rd] = this.carry(r[ra], 0, ca); if (word & 1) this.record(r[rd]); break;
          case 232: ca = (this.xer >>> 29) & 1; r[rd] = this.carry((~r[ra]) >>> 0, 0xffffffff, ca); if (word & 1) this.record(r[rd]); break;
          case 234: ca = (this.xer >>> 29) & 1; r[rd] = this.carry(r[ra], 0xffffffff, ca); if (word & 1) this.record(r[rd]); break;
          case 235: r[rd] = Math.imul(r[ra], r[rb]); if (word & 1) this.record(r[rd]); break;
          case 266: r[rd] = r[ra] + r[rb]; if (word & 1) this.record(r[rd]); break;
          case 284: r[ra] = ~(r[rd] ^ r[rb]); if (word & 1) this.record(r[ra]); break;
          case 316: r[ra] = r[rd] ^ r[rb]; if (word & 1) this.record(r[ra]); break;
          case 339: case 467: {
            const spr = ra | ((word >>> 6) & 992), name = ({1:'xer',8:'lr',9:'ctr'})[spr];
            if (!name) throw Error(`Unsupported SPR ${spr}`);
            if (xo === 339) r[rd] = this[name]; else this[name] = r[rd]; break;
          }
          case 412: r[ra] = r[rd] | ~r[rb]; if (word & 1) this.record(r[ra]); break;
          case 444: r[ra] = r[rd] | r[rb]; if (word & 1) this.record(r[ra]); break;
          case 459:
            if (!r[rb]) throw Error('Undefined division by zero');
            r[rd] = Math.floor(r[ra] / r[rb]); if (word & 1) this.record(r[rd]); break;
          case 476: r[ra] = ~(r[rd] & r[rb]); if (word & 1) this.record(r[ra]); break;
          case 491:
            if (!r[rb] || (r[ra] === 0x80000000 && r[rb] === 0xffffffff)) throw Error('Undefined signed division');
            r[rd] = Math.trunc((r[ra] | 0) / (r[rb] | 0)); if (word & 1) this.record(r[rd]); break;
          case 512:
            this.field((word >>> 23) & 7, this.xer >>> 28); this.xer = (this.xer & 0x1fffffff) >>> 0; break;
          case 534: r[rd] = m.read32le((base + r[rb]) >>> 0); break;
          case 536: value = r[rb] & 63; r[ra] = value >= 32 ? 0 : r[rd] >>> value; if (word & 1) this.record(r[ra]); break;
          case 598: break; // SYNC: sequential model only; no hardware cache/coherence claim.
          case 792: case 824: {
            const shift = xo === 824 ? rb : r[rb] & 63, input = r[rd], negative = (input | 0) < 0;
            r[ra] = shift >= 32 ? (negative ? 0xffffffff : 0) : (input | 0) >> shift;
            const lost = shift >= 32 ? input !== 0 : shift !== 0 && (input & (0xffffffff >>> (32 - shift))) !== 0;
            this.xer = ((this.xer & ~0x20000000) | (negative && lost ? 0x20000000 : 0)) >>> 0;
            if (word & 1) this.record(r[ra]); break;
          }
          case 922: r[ra] = (r[rd] << 16) >> 16; if (word & 1) this.record(r[ra]); break;
          case 954: r[ra] = (r[rd] << 24) >> 24; if (word & 1) this.record(r[ra]); break;
          default: throw Error(`Unsupported opcode31:${xo}`);
        }
        break;
      default: throw Error(`Unsupported primary opcode ${op}`);
    }
    this.pc = next; this.minimumSP = Math.min(this.minimumSP, r[1]); this.steps++;
  }
  invoke(address, args, stack, returnAddress, budget = 500000000) {
    this.r.fill(0); this.cr = this.xer = this.ctr = 0; this.lr = returnAddress >>> 0;
    this.r[1] = stack; this.minimumSP = stack; this.pc = address >>> 0; this.traceCursor = this.traceCount = 0;
    this.memory.reservation = null;
    for (let index = 0; index < args.length; index++)
      if (index < 8) this.r[3 + index] = args[index]; else this.memory.write32(stack + 8 + (index - 8) * 4, args[index]);
    const before = this.steps; let nextProgress = 10000000;
    while (this.pc !== (returnAddress >>> 0)) {
      const service = this.services.get(this.pc);
      if (service) {
        const destination = this.lr >>> 0;
        service(this);
        this.pc = destination;
      } else {
        try { this.step(); }
        catch (error) { throw Error(`${error.message}; PC=${hex(this.pc)}; tail=${JSON.stringify(this.trace())}`); }
      }
      const count = this.steps - before;
      if (count > budget) throw Error(`Model instruction budget exceeded at ${hex(this.pc)} (${count})`);
      if (this.progress && count >= nextProgress) { this.progress(count, this.pc); nextProgress += 10000000; }
    }
    if (this.r[1] !== (stack >>> 0)) throw Error('Model call did not restore SP');
    return { result: this.r[3] | 0, instruction_steps: this.steps - before, own_stack_bytes: stack - this.minimumSP };
  }
}
