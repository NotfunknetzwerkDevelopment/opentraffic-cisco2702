/* Reiner begrenzter Konsolen-Zustandsklassifizierer. Keine Ports, I/O, Uhr,
 * Zugangsdaten, Sendeaktionen oder automatische Antworten.
 *
 * EINE Instanz = EIN vom Caller frisch zugeordnetes Antwortfenster/contextId.
 * Neue Commands, beantwortete Fragen oder Moduswechsel verlangen einen neuen
 * extern begruendeten Kontext, nicht ein reset() aus unbekannten Consolebytes.
 * push() widerruft immer die vorige Stabilitaet, auch bei leerem Chunk.
 * settle({contextId,revision}) ist NUR die ausdrueckliche Callerattestation einer
 * ausserhalb gemessenen ruhigen Leitung. Das Modul misst weder Ruhe, Geraete-
 * frische noch Authentisierung und ist KEIN Commandframer/Terminalemulator.
 *
 * state ist nur bei stabilem, sauberem, erwartetem terminalem Kandidaten gesetzt.
 * candidate ist getrennte Literaldiagnostik und niemals eine Freigabe. observe
 * liefert immer state=unknown/matchesExpectation=false. Kein authenticated-Feld.
 * returnPermitted ist IMMERfalse; actions ist IMMERleer, auch bei Reload/Save.
 * IOS verlangt den ganzen erwarteten Hostnamen und den expliziten >/#-Modus.
 * Ein Prompt vor spaeterem Output oder mit abschliessendem LF/CRLF ist kein
 * terminaler Kandidat. Optionale Anmerkung nur HOST# (IPv4), Oktette0..255
 * in kanonischer Dezimalschreibweise (keine mehrstelligen fuehrenden Nullen).
 *
 * ASCII und CRLF/LF-Zeilengrenzen; CR ohne folgendesLF, ESC/ANSI, BS, DEL und
 * andere Controls werden NICHT entfernt/interpretiert. Sie tainten die Zeile.
 * Nach echterLF-Grenze bleibt unsafe_history als Kontextmarker: nur Diagnostik,
 * keine Freigabe. Vergangene erkannte Zustandszeilen oder ein settledZustand mit
 * spaeteren nonemptyBytes verhindern ebenfalls einen stillen Zustandswechsel.
 * Neue externe Kontexte sind Callerarbeit; Text allein beweist keine Identitaet.
 *
 * maxBytes32..32768/maxLineBytes8..4096 (<=maxBytes), kein Lifetime-Transcript.
 * Import kopiert echte Uint8Array/Buffer ohne Species/Iterator; SAB/Proxy/Fakes,
 * Unicode-Text, falsche Eingabe und Budgetfehler werden sticky failclosed.
 * Es gibt keine Sandboxgarantie gegen beliebigen vom Caller ausgefuehrten Code.
 */
import {types as utilTypes} from 'node:util';

export const CONSOLE_EXPECTATIONS_3_354=Object.freeze([
  'observe','ios-user','ios-privileged','bootmonitor','username','password',
  'pager','reload-confirm','save-question'
]);
const expectations=new Set(CONSOLE_EXPECTATIONS_3_354);
const hostRE=/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}(?![\s\S])/;
const idRE=/^[A-Za-z0-9_.:-]{1,64}(?![\s\S])/;
const u8Proto=Object.getPrototypeOf(Uint8Array.prototype);
const byteLength=Object.getOwnPropertyDescriptor(u8Proto,'byteLength').get;
const backingBuffer=Object.getOwnPropertyDescriptor(u8Proto,'buffer').get;
const copyBytes=Uint8Array.prototype.set;
const freeze=Object.freeze;
function record(value,allowed) {
  if(value===null||typeof value!=='object')throw new TypeError('Data record required');
  const proto=Object.getPrototypeOf(value);
  if(proto!==Object.prototype&&proto!==null)throw new TypeError('Plain data record required');
  const descriptors=Object.getOwnPropertyDescriptors(value),out=Object.create(null);
  for(const key of Reflect.ownKeys(descriptors)) {
    const d=descriptors[key];
    if(typeof key!=='string'||!allowed.includes(key)||!Object.hasOwn(d,'value'))
      throw new TypeError('Known own data properties required');
    out[key]=d.value;
  }
  return out;
}
function ipv4(s) {
  const parts=s.split('.');
  return parts.length===4&&parts.every(p=>/^(?:0|[1-9][0-9]{0,2})$/.test(p)&&Number(p)<=255);
}
function literal(line) {
  if(/^ap:[ \t]*$/.test(line))return {kind:'bootmonitor'};
  if(/^Username:[ \t]*$/.test(line))return {kind:'username'};
  if(/^Password:[ \t]*$/.test(line))return {kind:'password'};
  if(/^--More--[ \t]*$/.test(line))return {kind:'pager'};
  if(/^Proceed with reload\? \[confirm\][ \t]*$/.test(line))return {kind:'reload-confirm'};
  if(/^System configuration has been modified\. Save\? \[yes\/no\]:[ \t]*$/.test(line))
    return {kind:'save-question'};
  const m=/^([A-Za-z0-9][A-Za-z0-9_.:-]{0,127})([>#])(?:[ \t]+\(([0-9.]+)\))?[ \t]*$/.exec(line);
  if(!m||(m[3]!==undefined&&!ipv4(m[3])))return null;
  return {kind:m[2]==='>'?'ios-user':'ios-privileged',hostname:m[1],
          privilege:m[2]==='>'?'user':'privileged',IPv4_annotation:m[3]??null};
}

export class ConsoleState354 {
  #cfg;#line='';#lineBytes=0;#lineNumber=0;#pendingCR=false;#lineUnsafe=null;
  #unsafeHistory=false;#priorStates=0;#priorKinds=new Set();#settledKind=null;#lineRecorded=false;
  #revision=0;#bytes=0;#settled=false;#fatal=null;#settleFailure=null;
  constructor(options) {
    const o=record(options,['contextId','expectedHostname','expect','maxBytes','maxLineBytes']);
    if(typeof o.contextId!=='string'||!idRE.test(o.contextId))throw new TypeError('Explicit contextId required');
    if(!expectations.has(o.expect))throw new TypeError('Explicit known expectation required');
    const hostname=o.expectedHostname??null;
    if(hostname!==null&&(typeof hostname!=='string'||!hostRE.test(hostname)))throw new TypeError('Exact hostname profile required');
    if((o.expect==='ios-user'||o.expect==='ios-privileged')&&hostname===null)
      throw new TypeError('IOS expectation requires exact hostname');
    const maxBytes=o.maxBytes??32768,maxLineBytes=o.maxLineBytes??Math.min(512,maxBytes);
    if(!Number.isSafeInteger(maxBytes)||maxBytes<32||maxBytes>32768||
       !Number.isSafeInteger(maxLineBytes)||maxLineBytes<8||maxLineBytes>4096||maxLineBytes>maxBytes)
      throw new RangeError('Bounded console sizes required');
    this.#cfg=freeze({contextId:o.contextId,expectedHostname:hostname,expect:o.expect,maxBytes,maxLineBytes});
  }
  #block(reason) {
    this.#fatal??=reason;this.#settled=false;this.#line='';this.#settledKind=null;
  }
  #taint(reason) {
    this.#lineUnsafe??=reason;this.#line='';
  }
  #past(kind) {this.#priorStates++;this.#priorKinds.add(kind);}
  #newLine() {
    if(this.#lineUnsafe)this.#unsafeHistory=true;
    else {const seen=literal(this.#line);if(seen&&!this.#lineRecorded)this.#past(seen.kind);}
    this.#line='';this.#lineBytes=0;this.#lineNumber++;this.#lineUnsafe=null;this.#pendingCR=false;this.#lineRecorded=false;
  }
  #byte(b) {
    if(this.#pendingCR) {
      if(b===10){this.#newLine();return;}
      this.#pendingCR=false;this.#taint('bare_cr');
    }
    if(b===13){this.#pendingCR=true;return;}
    if(b===10){this.#newLine();return;}
    if(++this.#lineBytes>this.#cfg.maxLineBytes){this.#block('line_budget');return;}
    if((b<32&&b!==9)||b>=127){this.#taint(b===27?'ansi_or_escape':b===8?'backspace':'nonprintable_byte');return;}
    if(!this.#lineUnsafe)this.#line+=String.fromCharCode(b);
  }
  push(input) {
    this.#settled=false;this.#settleFailure=null;
    if(this.#revision===Number.MAX_SAFE_INTEGER){this.#block('revision_budget');return this.snapshot();}
    this.#revision++;
    if(this.#fatal)return this.snapshot();
    let bytes;
    try {
      let n;
      if(typeof input==='string') {
        n=input.length;
        if(n>this.#cfg.maxBytes-this.#bytes){this.#block('total_budget');return this.snapshot();}
        bytes=new Uint8Array(n);
        for(let i=0;i<n;i++) {
          const b=input.charCodeAt(i);if(b>127){this.#block('non_ascii_text');return this.snapshot();}
          bytes[i]=b;
        }
      } else {
        if(!utilTypes.isUint8Array(input))throw new TypeError('Real byte array required');
        if(utilTypes.isSharedArrayBuffer(backingBuffer.call(input)))throw new TypeError('Shared bytes forbidden');
        n=byteLength.call(input);
        if(n>this.#cfg.maxBytes-this.#bytes){this.#block('total_budget');return this.snapshot();}
        bytes=new Uint8Array(n);copyBytes.call(bytes,input);
      }
      if(bytes.length&&this.#settledKind!==null){this.#past(this.#settledKind);this.#settledKind=null;this.#lineRecorded=true;}
      this.#bytes+=bytes.length;
      for(const b of bytes){this.#byte(b);if(this.#fatal)break;}
    } catch {this.#block('invalid_chunk');}
    return this.snapshot();
  }
  settle(attestation) {
    this.#settled=false;this.#settleFailure=null;
    if(this.#fatal)return this.snapshot();
    let a;
    try{a=record(attestation,['contextId','revision']);}
    catch {this.#settleFailure='invalid_settle';return this.snapshot();}
    if(a.contextId!==this.#cfg.contextId){this.#settleFailure='wrong_context';return this.snapshot();}
    if(!Number.isSafeInteger(a.revision)||a.revision!==this.#revision) {
      this.#settleFailure='stale_revision';return this.snapshot();
    }
    this.#settled=true;
    const s=this.snapshot();
    if(s.candidate&&s.stable)this.#settledKind=s.candidate.kind;
    return s;
  }
  snapshot() {
    const candidate=this.#fatal||this.#pendingCR||this.#lineUnsafe?null:literal(this.#line);
    let reason=this.#fatal??this.#settleFailure;
    if(reason===null) {
      if(this.#pendingCR)reason='pending_cr';
      else if(this.#lineUnsafe)reason=this.#lineUnsafe;
      else if(this.#unsafeHistory)reason='unsafe_history';
      else if(this.#priorStates)reason='prior_state_in_context';
      else if(!candidate)reason='no_terminal_state';
      else if(!this.#settled)reason='unsettled';
      else if(this.#cfg.expect==='observe')reason='observe_only';
      else if(candidate.kind!==this.#cfg.expect)reason='unexpected_state';
      else if(candidate.hostname!==undefined&&candidate.hostname!==this.#cfg.expectedHostname)
        reason='hostname_mismatch';
    }
    const stable=this.#settled&&!this.#fatal&&!this.#settleFailure&&!this.#pendingCR&&
      !this.#lineUnsafe&&!this.#unsafeHistory&&!this.#priorStates&&candidate!==null;
    const matchesExpectation=stable&&reason===null;
    return freeze({contextId:this.#cfg.contextId,revision:this.#revision,
      expectation:this.#cfg.expect,expectedHostname:this.#cfg.expectedHostname,
      state:matchesExpectation?candidate.kind:'unknown',candidate:candidate?freeze({...candidate}):null,
      stable,matchesExpectation,reason,acceptedBytes:this.#bytes,lineBytes:this.#lineBytes,
      completedLines:this.#lineNumber,priorRecognizedStates:this.#priorStates,
      priorRecognizedKinds:freeze([...this.#priorKinds]),unsafeHistory:this.#unsafeHistory,
      blocked:this.#fatal!==null,returnPermitted:false,actions:freeze([])});
  }
}
