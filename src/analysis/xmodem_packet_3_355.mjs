/* Reiner XMODEM128-Paketencoder, keine I/O/Ports/Timer/Retry/Sendeaktionen.
 * encodeXmodem128(payload,sequence,mode): exakt128Bytes, seq1..255 (KEIN0/
 * Wrap), mode explizit 'crc16' oder 'checksum8'. Kein Padding/Defaultmodus.
 * Externes 'C'/0x43 kanncrc16 undNAK0x15 (=21decimal) checksum8 auswaehlen;
 * diese Funktion beobachtet/validiert keinenHandshake und erlaubt keinenSend.
 * SOH01/seq/(255-seq)/128Payload/CRC16XMODEMbigEndian bzw8BitSumme.
 * CRC16: Poly1021/init0/keinReflect/keinXorout; NURPayload, keinHeader.
 *
 * Nur echte Uint8Array/Buffer, SAB/Proxy/Fakes ausgeschlossen. Alle Typ-/Len-/
 * Seq-/Mode-/Budgetchecks vor Allokation; nativeBytecopy ohne Species/Iterator/
 * eigeneGetter. Input unveraendert, eigene Momentkopie vor Berechnung. Return
 * ist eine neue caller-owned mutableUint8Array ohne Alias zumInput/anderenCalls.
 * crc16Xmodem(bytes) ist ein begrenzter reiner Helper fuer0..128Bytes.
 * Keine Stream-, Transfer-, Timing-, ACK-, Wiederholungs- oder Zustellzusage.
 * Paketbildung ist KEIN Gate fuer Hardware-/Boot-/Sendefreigabe.
 */
import {types as utilTypes} from 'node:util';
const prototype=Object.getPrototypeOf(Uint8Array.prototype);
const byteLength=Object.getOwnPropertyDescriptor(prototype,'byteLength').get;
const backingBuffer=Object.getOwnPropertyDescriptor(prototype,'buffer').get;
const nativeSet=Uint8Array.prototype.set;
function snapshot(input,exact128) {
  if(!utilTypes.isUint8Array(input))throw new TypeError('Real Uint8Array or Buffer required');
  if(utilTypes.isSharedArrayBuffer(backingBuffer.call(input)))throw new TypeError('Shared bytes forbidden');
  const n=byteLength.call(input);
  if(exact128?n!==128:n>128)throw new RangeError(exact128?'Exactly128 bytes required':'At most128 bytes required');
  const copy=new Uint8Array(n);nativeSet.call(copy,input);return copy;
}
function crc(bytes) {
  let value=0;
  for(let i=0;i<bytes.length;i++) {
    value^=bytes[i]<<8;
    for(let bit=0;bit<8;bit++)value=((value<<1)^((value&0x8000)?0x1021:0))&0xffff;
  }
  return value;
}
export function crc16Xmodem(bytes) {return crc(snapshot(bytes,false));}
export function encodeXmodem128(payload,sequence,mode) {
  if(!Number.isInteger(sequence)||sequence<1||sequence>255)throw new RangeError('Sequence1..255 required');
  if(mode!=='crc16'&&mode!=='checksum8')throw new RangeError('Explicit crc16 or checksum8 mode required');
  const bytes=snapshot(payload,true),packet=new Uint8Array(mode==='crc16'?133:132);
  packet[0]=1;packet[1]=sequence;packet[2]=255-sequence;nativeSet.call(packet,bytes,3);
  if(mode==='crc16'){const value=crc(bytes);packet[131]=value>>>8;packet[132]=value&255;}
  else {let sum=0;for(let i=0;i<128;i++)sum+=bytes[i];packet[131]=sum&255;}
  return packet;
}
