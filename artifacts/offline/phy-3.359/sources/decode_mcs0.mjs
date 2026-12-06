/* Own independent finite non-HT OFDM decoder. No GNU Radio receiver code/import.
 * Profile: CF32LE, integer sample timing, declared10Msps, MCS0, no CFO/noise
 * guarantee. Known training/mapping constants are design references only.
 */
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

export const MAX_SAMPLES=1010000;
export const REFERENCES=Object.freeze({
  producer_template_v3:'b52112a816bc1bbd70ff36aa527be63083cb3c1ef9d1e3bed04fe03867e1e803',
  gr_ieee80211_TX_mapping_commit:'ad0598e4a874f4b8e1f391a1e0323e80df2b34ff',
  GNU_Radio_source_commit:'d5ce5ccb7b75069c046f8dbaa16c4451452d0b19',
  convolution:'K7, generator133/171octal, newest bit at registerMSB; no puncturing',
});
const ROOT=path.resolve(import.meta.dirname,'../../../..');
const sha=b=>createHash('sha256').update(b).digest('hex');
export class DecodeError extends Error{
  constructor(code,message){super(message);this.name='DecodeError';this.code=code;}
}
const need=(ok,code,message)=>{if(!ok)throw new DecodeError(code,message);};

/* Independent radix2 transform, negative-exponent forwardFFT. */
export function fft64(real,imag,inverse=false){
  need(real.length===64&&imag.length===64,'FFT_SIZE','FFT64 arrays required');
  const re=Float64Array.from(real),im=Float64Array.from(imag);
  for(let i=1,j=0;i<64;i++){
    let bit=32;for(;j&bit;bit>>=1)j^=bit;j^=bit;
    if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]];}
  }
  for(let width=2;width<=64;width*=2){
    const angle=(inverse?2:-2)*Math.PI/width,ur=Math.cos(angle),ui=Math.sin(angle);
    for(let begin=0;begin<64;begin+=width){
      let wr=1,wi=0;
      for(let j=0;j<width/2;j++){
        const a=begin+j,b=a+width/2,tr=wr*re[b]-wi*im[b],ti=wr*im[b]+wi*re[b];
        re[b]=re[a]-tr;im[b]=im[a]-ti;re[a]+=tr;im[a]+=ti;
        const next=wr*ur-wi*ui;wi=wr*ui+wi*ur;wr=next;
      }
    }
  }
  if(inverse)for(let k=0;k<64;k++){re[k]/=64;im[k]/=64;}
  return {re,im};
}
const LTF53=Object.freeze([1,1,-1,-1,1,1,-1,1,-1,1,1,1,1,1,1,-1,-1,1,1,-1,1,-1,1,1,1,1,0,1,-1,-1,1,1,-1,1,-1,1,-1,-1,-1,-1,-1,1,1,-1,-1,1,-1,1,-1,1,1,1,1]);
const PILOTS=Object.freeze([-21,-7,7,21]),ACTIVE=[],DATA=[];
for(let k=-26;k<=26;k++)if(k){ACTIVE.push(k);if(!PILOTS.includes(k))DATA.push(k);}
const bin=k=>(k+64)%64;
const lf=Float64Array.from({length:64},(_,k)=>{const carrier=k<32?k:k-64;return carrier>=-26&&carrier<=26?LTF53[carrier+26]:0;});
const lt=fft64(lf,new Float64Array(64),true);
const ltfEnergy=lt.re.reduce((v,x,k)=>v+x*x+lt.im[k]*lt.im[k],0);

export function crc32(bytes){
  let c=0xffffffff;
  for(const v of bytes){c^=v;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0);}
  return (~c)>>>0;
}
const parity=x=>{x^=x>>>4;x^=x>>>2;x^=x>>>1;return x&1;};

/* 64-state maximum-likelihood Viterbi, independently implemented. */
export function viterbiHalf(soft,{finalState=null}={}){
  need(soft.length>0&&soft.length%2===0&&soft.length<=2*32784,'FEC_SIZE','bounded even coded-bit vector required');
  const steps=soft.length/2,trace=new Uint8Array(steps*64).fill(255);
  let old=new Float64Array(64).fill(Infinity),total=0;old[0]=0;
  for(let t=0;t<steps;t++){
    const next=new Float64Array(64).fill(Infinity),a=soft[2*t],b=soft[2*t+1];
    need(Number.isFinite(a)&&Number.isFinite(b),'FEC_INPUT','finite soft values required');
    for(let s=0;s<64;s++)if(Number.isFinite(old[s]))for(let bit=0;bit<2;bit++){
      const register=s|(bit<<6),target=register>>>1;
      const ca=parity(register&0o133),cb=parity(register&0o171);
      const metric=old[s]+(a-(ca?1:-1))**2+(b-(cb?1:-1))**2;
      if(metric<next[target]){next[target]=metric;trace[t*64+target]=s;}
    }
    const floor=Math.min(...next);need(Number.isFinite(floor),'FEC_PATH','no finite trellis path');
    total+=floor;for(let k=0;k<64;k++)next[k]-=floor;old=next;
  }
  let last=finalState;
  if(last===null){last=0;for(let k=1;k<64;k++)if(old[k]<old[last])last=k;}
  need(Number.isInteger(last)&&last>=0&&last<64&&Number.isFinite(old[last]),'FEC_END','invalid endpoint');
  const bits=new Uint8Array(steps),selected=last;
  for(let t=steps-1;t>=0;t--){bits[t]=last>>>5;last=trace[t*64+last];need(last!==255,'FEC_TRACE','missing predecessor');}
  need(last===0,'FEC_START','nonzero initial trellis state');
  let register=0,hardMismatches=0;
  for(let t=0;t<steps;t++){
    register=(register>>>1)|(bits[t]<<6);
    hardMismatches+=parity(register&0o133)!==(soft[2*t]>0?1:0)?1:0;
    hardMismatches+=parity(register&0o171)!==(soft[2*t+1]>0?1:0)?1:0;
  }
  return {bits,metric:total+old[selected],hardMismatches,finalState:selected};
}
export function deinterleave48(received){
  need(received.length===48,'INTERLEAVE_SIZE','one BPSK symbol required');
  return Float64Array.from({length:48},(_,k)=>received[3*(k%16)+Math.floor(k/16)]);
}
function pilotPolarity(index){
  let state=127,feedback=0;
  for(let k=0;k<=index%127;k++){feedback=((state>>>6)^(state>>>3))&1;state=((state<<1)&127)|feedback;}
  return 1-2*feedback;
}
function loadSamples(bytes){
  need(Buffer.isBuffer(bytes),'INPUT_TYPE','owned NodeBuffer required');
  need(bytes.length%8===0&&bytes.length>=400*8&&bytes.length<=MAX_SAMPLES*8,'INPUT_SIZE','finite CF32LE sample budget');
  const copy=Buffer.from(bytes),n=copy.length/8,re=new Float64Array(n),im=new Float64Array(n),energy=new Float64Array(n+1);
  let max=0;
  for(let k=0;k<n;k++){
    const r=copy.readFloatLE(k*8),i=copy.readFloatLE(k*8+4);
    need(Number.isFinite(r)&&Number.isFinite(i),'NONFINITE','nonfinite IQ sample');re[k]=r;im[k]=i;
    const e=r*r+i*i;energy[k+1]=energy[k]+e;max=Math.max(max,e);
  }
  need(max>1e-20,'ZERO_SIGNAL','zero or vanishing signal');
  return {re,im,energy,max,snapshot:copy,n};
}
function cross(a,b,p,q,length){
  let r=0,i=0,ea=0,eb=0;
  for(let k=0;k<length;k++){
    const ar=a.re[p+k],ai=a.im[p+k],br=b.re[q+k],bi=b.im[q+k];
    r+=ar*br+ai*bi;i+=ai*br-ar*bi;ea+=ar*ar+ai*ai;eb+=br*br+bi*bi;
  }
  return {r,i,score:ea&&eb?(r*r+i*i)/(ea*eb):0,ea,eb};
}
function findTiming(x){
  const candidates=[];
  for(let p=192;p+128<=x.n;p++){
    const e=x.energy[p+64]-x.energy[p];if(e<x.max*0.01)continue;
    const fit=cross(x,lt,p,0,64);if(fit.score<0.995)continue;
    const repeated=cross(x,x,p+64,p,64);if(repeated.score<0.995)continue;
    const start=p-192,prefix=x.energy[start];if(prefix>x.max*1e-8)continue;
    const stf=cross(x,x,start+32,start+16,128);if(stf.score<0.995)continue;
    candidates.push({start,firstLTF:p,fit,repeated,stf});
    need(candidates.length<=16,'TIMING_AMBIGUOUS','excess training candidates');
  }
  need(candidates.length===1,'TIMING',candidates.length?'ambiguous training sequence':'complete STF/LTF not found');
  const t=candidates[0],angle=Math.atan2(t.repeated.i,t.repeated.r);
  need(Math.abs(angle)<0.02,'CFO_UNSUPPORTED','profile excludes significant frequency offset');
  return {...t,CFO_radians_per_sample:angle/64};
}
function spectrum(x,start){
  need(start>=0&&start+64<=x.n,'TRUNCATED','incomplete OFDM FFT window');
  return fft64(x.re.subarray(start,start+64),x.im.subarray(start,start+64));
}
function channel(x,t){
  const a=spectrum(x,t.firstLTF),b=spectrum(x,t.firstLTF+64),re=new Float64Array(64),im=new Float64Array(64);
  for(const k of ACTIVE){const z=bin(k),sign=lf[z];re[z]=(a.re[z]+b.re[z])/(2*sign);im[z]=(a.im[z]+b.im[z])/(2*sign);need(re[z]**2+im[z]**2>1e-18,'CHANNEL','missing active training carrier');}
  return {re,im};
}
function demod(x,start,h,index){
  const f=spectrum(x,start),re=new Float64Array(64),im=new Float64Array(64);
  for(const k of ACTIVE){const z=bin(k),den=h.re[z]**2+h.im[z]**2;re[z]=(f.re[z]*h.re[z]+f.im[z]*h.im[z])/den;im[z]=(f.im[z]*h.re[z]-f.re[z]*h.im[z])/den;}
  const polarity=pilotPolarity(index);let pr=0,pi=0;
  for(let k=0;k<4;k++){const z=bin(PILOTS[k]),sign=(k===3?-1:1)*polarity;pr+=sign*re[z];pi+=sign*im[z];}
  const phase=Math.atan2(pi,pr),cr=Math.cos(phase),ci=Math.sin(phase);
  let pilotError=0;
  for(let k=0;k<4;k++){const z=bin(PILOTS[k]),sign=(k===3?-1:1)*polarity,rr=re[z]*cr+im[z]*ci,ii=im[z]*cr-re[z]*ci;pilotError+=(rr-sign)**2+ii*ii;}
  pilotError=Math.sqrt(pilotError/4);need(pilotError<0.08,'PILOTS','pilot mapping/channel outside narrow profile');
  const soft=new Float64Array(48);let error=0;
  for(let j=0;j<48;j++){const z=bin(DATA[j]),rr=re[z]*cr+im[z]*ci,ii=im[z]*cr-re[z]*ci;soft[j]=rr;error+=(Math.abs(rr)-1)**2+ii*ii;}
  error=Math.sqrt(error/48);need(error<0.08,'BPSK','symbol outside narrow BPSK profile');
  return {soft:deinterleave48(soft),EVM:error,pilotError,phase};
}
function parseSignal(bits){
  need(bits.length===24,'LSIG_SIZE','24decoded signal bits');
  const rate=(bits[0]<<3)|(bits[1]<<2)|(bits[2]<<1)|bits[3];let length=0,par=0;
  for(let k=0;k<18;k++)par^=bits[k];for(let k=0;k<12;k++)length|=bits[k+5]<<k;
  need(bits[4]===0,'LSIG_RESERVED','reserved bit is nonzero');need(par===0,'LSIG_PARITY','signal parity failed');
  need(bits.slice(18).every(v=>v===0),'LSIG_TAIL','signal tail failed');
  need(rate===0x0d,'RATE_UNSUPPORTED','only decoded BPSK1/2 RATE1101 supported');
  need(length>=4&&length<=4095,'LENGTH','bounded PSDU with FCS required');
  return {RATE_bits:Array.from(bits.slice(0,4)).join(''),RATE_value:rate,LENGTH_bytes:length,parity_ok:true,reserved_zero:true,tail_zero:true};
}
function recoverData(bits,length){
  let seed=0,matches=0;
  for(let initial=1;initial<128;initial++){
    let state=initial,ok=true;
    for(let j=0;j<7;j++){const feedback=((state>>>6)^(state>>>3))&1;if(feedback!==bits[j])ok=false;state=((state<<1)&127)|feedback;}
    if(ok){seed=initial;matches++;}
  }
  need(matches===1,'SCRAMBLER_SEED','no unique nonzero SERVICE-derived scrambler seed');
  let state=seed;const plain=new Uint8Array(bits.length);
  for(let k=0;k<bits.length;k++){const feedback=((state>>>6)^(state>>>3))&1;plain[k]=bits[k]^feedback;state=((state<<1)&127)|feedback;}
  need(plain.slice(0,16).every(v=>v===0),'SERVICE','SERVICE reserved bits failed');
  const tail=16+8*length;need(bits.slice(tail,tail+6).every(v=>v===0),'DATA_TAIL','encoder tail failed');
  need(plain.slice(tail+6).every(v=>v===0),'PAD','padding bits failed');
  const psdu=Buffer.alloc(length);for(let k=0;k<length;k++)for(let b=0;b<8;b++)psdu[k]|=plain[16+8*k+b]<<b;
  const actual=psdu.readUInt32LE(length-4),expected=crc32(psdu.subarray(0,length-4));
  need(actual===expected,'FCS','decoded PSDU FCS failed');return {psdu,seed,FCS:actual};
}
export function decodeCF32LE(bytes,{sampleRate,expectedPSDU=null}={}){
  need(sampleRate===10000000,'SAMPLE_RATE','only explicitly declared10Msps profile');
  if(expectedPSDU!==null)need(Buffer.isBuffer(expectedPSDU)&&expectedPSDU.length>=4&&expectedPSDU.length<=4095,'EXPECTED_SIZE','bounded owned expectedPSDU required');
  const expected=expectedPSDU===null?null:Buffer.from(expectedPSDU),x=loadSamples(bytes),t=findTiming(x),h=channel(x,t);
  const ls=demod(x,t.start+336,h,0),fecSignal=viterbiHalf(ls.soft,{finalState:0}),signal=parseSignal(fecSignal.bits);
  const count=Math.ceil((16+8*signal.LENGTH_bytes+6)/24),coreEnd=t.start+400+80*count;
  need(coreEnd<=x.n,'TRUNCATED','LENGTH-derived DATA symbols do not fit input');
  const coded=new Float64Array(count*48);let evm=ls.EVM,pilotEVM=ls.pilotError,maxPhase=Math.abs(ls.phase);
  for(let j=0;j<count;j++){const z=demod(x,t.start+416+j*80,h,j+1);coded.set(z.soft,j*48);evm=Math.max(evm,z.EVM);pilotEVM=Math.max(pilotEVM,z.pilotError);maxPhase=Math.max(maxPhase,Math.abs(z.phase));}
  const fecData=viterbiHalf(coded),data=recoverData(fecData.bits,signal.LENGTH_bytes);
  const after=Math.min(coreEnd+1,x.n);need(x.energy[x.n]-x.energy[after]<=x.max*1e-8,'EXTRA_ENERGY','expected one finite burst plus atmost one rolloff sample');
  if(expected!==null)need(data.psdu.equals(expected),'EXPECTED_PSDU','decoded PSDU differs from independent expected bytes');
  const report={ok:true,profile:'independent finite nonHT-MCS0-noCFO software decoder',input:{bytes:x.snapshot.length,samples:x.n,sha256:sha(x.snapshot),datatype:'cf32_le',sample_rate_declared:sampleRate,physical_clock_measured:false},timing:{frame_start_sample:t.start,first_LTF_sample:t.firstLTF,LSIG_FFT_start:t.start+336,first_DATA_FFT_start:t.start+416,core_end_exclusive:coreEnd,DATA_symbols:count,STF_periodicity_score:t.stf.score,LTF_template_score:t.fit.score,LTF_repeat_score:t.repeated.score,CFO_radians_per_sample_estimate:t.CFO_radians_per_sample},LSIG:signal,FEC:{LSIG_hard_mismatches:fecSignal.hardMismatches,DATA_hard_mismatches:fecData.hardMismatches,DATA_final_state:fecData.finalState},scrambler:{seed_from_SERVICE:data.seed,SERVICE_zero:true,tail_and_pad_checked:true},quality:{max_BPSK_RMS_EVM:evm,max_pilot_RMS_EVM:pilotEVM,max_pilot_phase_correction_radians:maxPhase},PSDU:{bytes:data.psdu.length,sha256:sha(data.psdu),FCS_uint32:data.FCS,FCS_verified:true,expected_comparison:expected===null?null:true},design_references:REFERENCES,claims:{GR_decoder_reused:false,MAC_or_GN_or_CAM_validated:false,physical_80211p_or_RF_proof:false,hardware:false},limits:['Only finite synthetic one-burst CF32LE/integer timing/MCS0/no significantCFO and lowdistortion profile. Not a general radio receiver.','Declared10Msps supplies seconds; normalized samples/decoder success do not measure a physical sampleclock or RFcarrier.','Training constants and TXmapping references are shared standards data; FFT/Viterbi/descrambler/CRC implementation is own Node code.','FCS verifies decoded bytes underCRC32, not authenticity, RF provenance, OCB/GN/BTP/CAM validity or delivery.']};
  return {report,psdu:Buffer.from(data.psdu)};
}
const within=(base,p)=>{const r=path.relative(base,p);return r!==''&&r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r);};
function localPath(arg){
  need(typeof arg==='string'&&arg.length>0&&!/\0|^\\\\|^\/\/|^[A-Za-z][A-Za-z0-9+.-]*:\/\//.test(arg)&&!arg.replace(/^[A-Za-z]:/,'').includes(':'),'PATH','local project path required');
  const absolute=path.resolve(arg);need(within(ROOT,absolute),'PATH','path outside project');return absolute;
}
function readLocal(arg,max){const f=localPath(arg),real=fs.realpathSync(f);need(within(fs.realpathSync(ROOT),real),'PATH','resolved input outside project');const st=fs.statSync(real);need(st.isFile()&&st.size<=max,'FILE','bounded regular input required');return fs.readFileSync(real);}
function newOutput(arg){const f=localPath(arg);need(!fs.existsSync(f),'OUTPUT_EXISTS','refusing existing output');let p=path.dirname(f);while(!fs.existsSync(p))p=path.dirname(p);need(p===ROOT||within(fs.realpathSync(ROOT),fs.realpathSync(p)),'PATH','output ancestor outside project');return f;}
function save(f,bytes){fs.mkdirSync(path.dirname(f),{recursive:true});need(within(fs.realpathSync(ROOT),fs.realpathSync(path.dirname(f))),'PATH','resolved output outside project');fs.writeFileSync(f,bytes,{flag:'wx'});}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    const o={};for(let i=2;i<process.argv.length;i++){const key=process.argv[i];need(['--iq','--sample-rate','--expected-psdu','--out','--decoded-psdu','--own-offline-input'].includes(key)&&!Object.hasOwn(o,key),'ARGS','unknown or repeated argument');if(key==='--own-offline-input')o[key]=true;else{need(i+1<process.argv.length,'ARGS','missing value');o[key]=process.argv[++i];}}
    need(o['--iq']&&o['--sample-rate']==='10000000'&&o['--own-offline-input']===true,'ARGS','--iq FILE --sample-rate10000000 --own-offline-input required');
    const out=o['--out']?newOutput(o['--out']):null,psduOut=o['--decoded-psdu']?newOutput(o['--decoded-psdu']):null;need(!out||out!==psduOut,'OUTPUT_ALIAS','distinct output files required');
    const input=readLocal(o['--iq'],MAX_SAMPLES*8),expected=o['--expected-psdu']?readLocal(o['--expected-psdu'],4095):null;
    const result=decodeCF32LE(input,{sampleRate:10000000,expectedPSDU:expected});
    result.report.input.own_offline_source_declared=true;result.report.input.provenance_authenticated=false;
    if(psduOut)save(psduOut,result.psdu);const json=JSON.stringify(result.report,null,2)+'\n';if(out)save(out,json);else process.stdout.write(json);
  }catch(e){process.stderr.write(JSON.stringify({ok:false,code:e.code||'IO',message:e.message})+'\n');process.exitCode=1;}
}
