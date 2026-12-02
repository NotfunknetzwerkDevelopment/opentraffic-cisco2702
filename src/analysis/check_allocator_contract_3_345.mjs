/* Hash-/word-bound static allocator contract only. No CPU, allocator return,
 * heap state, live globals, original byte export or hardware execution. */
import fs from 'node:fs';import path from 'node:path';import{fileURLToPath}from'node:url';
import{createHash}from'node:crypto';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const CB=0x01003000,DB=0x021177a0,ORIGINAL='ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db';
const sha=b=>createHash('sha256').update(b).digest('hex');
export function checkAllocatorContract(file){
const raw=fs.readFileSync(file);
if(raw.length!==44866296||sha(raw)!==ORIGINAL)throw Error('Unbekanntes PPC-Original');
const initialData=VA=>{const FILE=VA-DB;return FILE>=0&&FILE+4<=raw.length?{VA,FILE,word:raw.readUInt32BE(FILE),not_live:true}:{VA,file_backed:false,live_value_unknown:true};};
let assertions=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
const anchors=[
 [0x408b70,0x80810000],[0x408b74,0x80640004],[0x408b78,0x3863fffc],[0x408b7c,0x4e800020],
 [0x301320,0x3ec00473],[0x301370,0x48107801],[0x301374,0x80163d60],[0x30137c,0x7c0903a6],[0x301380,0x4e800421],
 [0x1ae238,0x4e800020],
 [0x301384,0x2f990000],[0x301388,0x419c0014],[0x301390,0x8009df80],[0x301394,0x7f990000],[0x301398,0x409d001c],
 [0x3013b4,0x3d200567],[0x3013b8,0x83c942ec],[0x3013dc,0x83fe0008],
 [0x30140c,0x801f0004],[0x301414,0x40be03c8],[0x301418,0x801f0080],[0x30141c,0x7f990000],[0x301420,0x419d03bc],
 [0x301424,0x801f00f4],[0x301428,0x70090040],[0x301430,0x700b0020],
 [0x301530,0x801f0010],[0x30153c,0x4e800421],[0x30154c,0xabbb001c],
 [0x301614,0xa93b001c],[0x30161c,0x801b0020],[0x30162c,0xb13b001c],[0x301630,0x7c007a14],[0x301638,0x901b0024],[0x30163c,0x901b0034],
 [0x3017ac,0x7f85e378],[0x3017b0,0x7f24cb78],[0x3017b4,0x480032c1],
 [0x3017f0,0x3b600000],[0x301810,0x7f63db78],[0x301864,0x4e800020],
 [0x2fee00,0x3d200567],[0x2fee04,0x390942ec],[0x2fee14,0x3d200473],[0x2fee18,0x39293d60],[0x2fee1c,0x39290014],[0x2fee20,0x48096bad],
 [0x2fee2c,0x809f0080],[0x2fee30,0x2f840000],[0x2fee34,0x419e0048],
 [0x2fee5c,0x80630004],[0x2fee60,0x388400cc],[0x2fee64,0x4807f615],
 [0x2fee68,0x38000084],[0x2fee6c,0x39200044],[0x2fee70,0x901f0084],[0x2fee74,0x913f008c],
 [0x2fee80,0x48001f6d],[0x2fee8c,0x9069df80],
 [0x395aa0,0x93bf0080],[0x395ab4,0x913f008c],[0x395ac4,0x937f0100],[0x395ad8,0x38a00024],[0x395adc,0x48072605],
 [0x2fef34,0x801f0008],[0x2fef38,0x38800002],[0x2fef40,0x7c0903a6],[0x2fef44,0x4e800421],
 [0x3001a4,0x386004c0],[0x3001a8,0x49afb8dd],[0x3001ac,0x7c7f1b79],
 [0x3001d4,0x813e0100],[0x3001e4,0x809e0080],[0x3001e8,0x2f840000],[0x3001ec,0x41be023c],
 [0x3001f0,0x80690004],[0x3001f4,0x3ac400cc],[0x3001f8,0x7ec4b378],
 [0x3001fc,0x38a00000],[0x300200,0x38c00000],[0x300204,0x38e00000],[0x300208,0x4808428d],[0x30020c,0x7c7a1b79],
 [0x3003e0,0x393a0004],[0x3003e8,0x913f0020],[0x3003ec,0x901a0000],[0x3003f8,0x813f0020],[0x3003fc,0x39290084],[0x300400,0x913f0024],[0x300404,0x913f0034],
 [0x30040c,0x7fe3fb78],[0x300410,0x3b000000],[0x300414,0x49afb631],
 [0x300428,0x3d200473],[0x30042c,0x80093df0],[0x300430,0x2f800000],[0x300434,0x419e0010],[0x300438,0x7fe3fb78],[0x300440,0x4e800421],
 [0x3006b8,0x93df00b0],[0x300778,0x7f03c378],
 [0x1dfbaa8,0x4a58a059],
 [0x384530,0x48005cb9],
 [0x394e40,0x8129000c],[0x394e48,0x4e800421]
];
for(const[p,w]of anchors)check(raw.readUInt32BE(p)===w,'Original word '+p.toString(16));
const target=(p,w)=>{let d=w&0x3fffffc;if(d&0x2000000)d-=0x4000000;return(w&2?d-CB:p+d)>>>0;};
const calls=[[0x301370,0x408b70],[0x2fee20,0x3959cc],[0x3001a8,0x1dfba84],[0x300208,0x384494],[0x300414,0x1dfba44],[0x3017b4,0x304a74],[0x1dfbaa8,0x385b00],[0x384530,0x38a1e8],[0x2fee64,0x37e478],[0x2fee80,0x300dec]];
for(const[p,t]of calls)check(target(p,raw.readUInt32BE(p))===t,'Original call '+p.toString(16));
const tableVA=0x04733d74,table=Array.from({length:9},(_,i)=>raw.readUInt32BE(tableVA-DB+4*i));
check(JSON.stringify(table)===JSON.stringify([0x01303130,0x01302100,0x01301eb4,0x013037d4,0x01300268,0x01300278,0x01302f38,0x01300288,0x01301908]),'Default callback table');
check(initialData(0x04733d60).word===CB+0x1ae238,'File initializer of mandatory hook');
check(initialData(0x04733df0).word===0,'File initializer of nullable hook');
check(raw.readUInt16BE(0x0404fd50-DB)===0x84,'File initializer halfword, never a live value');
const ranges={
 "allocator": {
  "begin": 3150612,
  "end_exclusive": 3151976,
  "sha256": "8bff0682a353a2dc6fe29675f2ac0f734b482475e164a3dd72ff92b51d061597"
 },
 "pool_callback": {
  "begin": 3141300,
  "end_exclusive": 3141860,
  "sha256": "ac979ab71831cbbf0d00b3fddffa415acd60704eec085ef01524e892cdafdd5f"
 },
 "pool_wrapper": {
  "begin": 3141076,
  "end_exclusive": 3141300,
  "sha256": "5df5dd90ebccdb8e5e8e534ed96f76af9d1d9a207321549aeb727072fc9d8d67"
 },
 "pool_constructor": {
  "begin": 3758540,
  "end_exclusive": 3758908,
  "sha256": "813b9a08f87c07c05855b0a3b36b47f68aa54baed5532b192b44747f16fd7e14"
 },
 "packet_constructor": {
  "begin": 3146032,
  "end_exclusive": 3147732,
  "sha256": "67ac28b925e017d73446e041772b102fa7ac31151f11dabaa82f1bd11a80cbc9"
 },
 "caller_pc_reader": {
  "begin": 4230000,
  "end_exclusive": 4230016,
  "sha256": "d9f6b9fb1f54394fa95e8157019d2d7405312da7def11c7833d8211fcc37c85e"
 },
 "mandatory_default_leaf": {
  "begin": 1761848,
  "end_exclusive": 1761852,
  "sha256": "f332ea5b5437103cbb6f1508679da89eec9288ad775c96c439a17fccabe3de8e"
 },
 "header_allocator_wrapper": {
  "begin": 31439492,
  "end_exclusive": 31439552,
  "sha256": "cbcd5bb8bc7fc6ee7f3d4ad97e7312cccc188a7025d728831351169bfbb6c39b"
 },
 "heap_prefix": {
  "begin": 3687572,
  "end_exclusive": 3687828,
  "sha256": "47c93e51e8e3d5c049e74981bc6cc710d597aa2f6254091cf7f09d9aae474f4d"
 },
 "allocator_failure_notification": {
  "begin": 3164788,
  "end_exclusive": 3165160,
  "sha256": "1eeb21939f860a63dc74fec9dafcc91637ca5e207b1165b8ac4e8d394c18d13b"
 },
 "list_registration_prefix": {
  "begin": 3755492,
  "end_exclusive": 3755612,
  "sha256": "9ec428227734265412bf1e190179ebb318e8dfcb05a546a0517a43b1c8573370"
 },
 "max_pool_reader": {
  "begin": 3149292,
  "end_exclusive": 3149336,
  "sha256": "05cbe72e1f368aad476d28586e964ada1380f1ae712f29f239a721c9b280cb2c"
 }
};
for(const [name,r]of Object.entries(ranges))check(sha(raw.subarray(r.begin,r.end_exclusive))===r.sha256,'Originalbereich '+name);
const numerical_checks=[];
for(const [name,N,delta,headroom,pool80,B,accept]of [
 ['headroom16C',64n,4n,0x16cn,300n,0x64000000n,true],
 ['headroom18F-extra-capacity',128n,16n,0x18fn,540n,0x64000000n,true],
 ['high-aligned-end',64n,4n,0x16cn,300n,0xfffffe04n,true],
 ['exclusive-end-wrap-control',64n,4n,0x16cn,300n,0xfffffe08n,false]]){
 const A=(delta+headroom+3n)&~3n,request=N-0x84n+A,P20=B+4n;
 const requested=pool80+0xccn,end=B+requested,copy_end=P20+0x84n+pool80+0x44n,dest=P20+A-delta;
 const noWrap=B>=0n&&B<=0xffffffffn&&(B&3n)===0n&&A<=0xffffffffn&&request>=0n&&request<=pool80&&pool80<=0x7fffffffn&&P20<=0xffffffffn&&dest>=P20&&dest<=0xffffffffn&&end<=0xffffffffn;
 check(copy_end===end,'Kapazitaetsidentitaet '+name);
 check(end-dest===N+delta+0x44n+(pool80-request),'Verfuegbare Laenge '+name);
 check(noWrap===accept,'Eigener NoWrap-Kontext '+name);
 numerical_checks.push({name,inputs:{N:Number(N),header_delta:Number(delta),headroom:Number(headroom),A:Number(A),request:Number(request),pool80:Number(pool80),B:Number(B)},P20:Number(P20),destination:Number(dest),requested_backing_bytes:Number(requested),exclusive_end_mathematical:end.toString(),exclusive_end_mod32:Number(end&0xffffffffn),mathematical_available_bytes:Number(end-dest),capacity_identity:true,own_NoWrap_profile_accepts:noWrap,original_allocator_executed:false,original_error_or_heap_return_claimed:false});
}
const report={kind:'static original allocator contract, not allocation success',status:'static_contract_passed',work_milestone:'3.345',created_utc:new Date().toISOString(),original:{bytes:raw.length,sha256:sha(raw),code_FILE_to_VA_bias:CB,data_VA_to_FILE_bias:DB},source_sha256:Object.fromEntries(['src/analysis/check_allocator_contract_3_345.mjs'].map(p=>[p,sha(fs.readFileSync(path.join(ROOT,p)))])),assertions,original_CPU_steps:0,ranges,checks:{original_instruction_words:anchors.length,relative_calls:calls.length,default_table_entries:table.length,range_hashes:Object.keys(ranges).length,scalar_contexts:numerical_checks.length},numerical_checks,calls:calls.map(([FILE,target_FILE])=>({FILE,target_FILE})),default_callback_table:{VA:tableVA,sha256:sha(raw.subarray(tableVA-DB,tableVA-DB+36)),entries:table.map((VA,i)=>({pool_offset:8+4*i,VA,FILE:VA-CB}))},hooks:{mandatory:{slot_VA:0x04733d60,call_FILE:0x301380,null_test:false,file_initializer:initialData(0x04733d60),initial_leaf_FILE:0x1ae238,leaf_is_BLR:true,runtime_target_proven:false},optional_packet_constructor:{slot_VA:0x04733df0,read_FILE:0x30042c,null_guard_FILE:0x300430,conditional_call_FILE:0x300440,file_initializer:initialData(0x04733df0),runtime_null_proven:false}},request_guards:{size_register:'r25',negative_guard_FILE:0x301388,global_signed_max_VA:0x0563df80,global_compare_FILE:0x301394,pool_signed_capacity_offset:0x80,pool_compare_FILE:0x30141c,pool_skip_if_size_greater_FILE:0x301420,OldP_not_an_argument:true,no_explicit_source_backing_nonalias_check:true},standard_backing_branch:{pool100_required_nonnull:true,pool80_required_signed_positive:true,object_request_bytes:0x4c0,object_allocator_FILE:0x1dfba84,object_heap_callee_FILE:0x385b00,backing_allocator_FILE:0x384494,backing_arguments:['native BE32 heap/pool ID [Pool100+4]','Pool80+0xCC',0,0,0],backing_pointer_register:'r26',P20:'B+4',P24_and_P34_initial:'P20+0x84',P_B0:'Pool',P24_and_P34_returned_by_301314:'P20+u16[0404FD50]',backing_allocation_failure:'30040C..414 frees packet object via1DFBA44; returns r24=0 after normal helper return',default_wrapper_pool84:0x84,default_wrapper_pool8C:0x44,global_halfword_file_initializer:0x84,global_halfword_live_value_proven:false},conditional_capacity_identity:{conditions:['default configured nonzero-capacity pool wrapper completed','same Pool80/Pool8C across construction and copy','H=u16[0404FD50]=0x84','32-bit arithmetic does not wrap','heap call succeeded with a valid block of its requested size'],identity:'P20+H+Pool80+Pool8C = (B+4)+0x84+Pool80+0x44 = B+(Pool80+0xCC)',establishes_only:'configuration/request/end-address consistency; no live or uniqueness guarantee'},named_remaining_boundaries:[{FILE:0x1dfbaa8,target_FILE:0x385b00,purpose:'packet-object heap allocation, no result inserted'},{FILE:0x384530,target_FILE:0x38a1e8,purpose:'backing heap validation/selection before deep heap state'},{FILE:0x394e48,target:'[[list_root+0x34]+0x0C]',purpose:'runtime list registration callback'},{FILE:0x301444,target:'[Pool+0x10]',purpose:'custom pool path flag0x20 trusts callback return'},{FILE:0x30153c,target:'[Pool+0x10]',purpose:'default pool obtain path, may use cached objects'}],disjointness_conclusion:'No unconditional backing nonalias proof.301314 receives size only, cached/callback/heap uniqueness relies on further software invariants; default file initializer is not a live binding. No original path is claimed to guarantee a disjoint target for an arbitrary OldP.',own_C_allocator_inventory:{searched:'production src/**/*.c,*.h for malloc/calloc/realloc/free/arena/bump/nf_*alloc; test files excluded',found:'only host-side Unicorn harness malloc/free, no freestanding owned target allocator found',new_allocator_implemented:false},hardware_access:false,network_access:false,live_global_values_inferred_from_file:false,original_returns_inserted:false,raw_original_bytes_exported:false};
check(sha(fs.readFileSync(file))===ORIGINAL,'Original nach Pruefung unveraendert');
report.assertions=assertions;
report.scalar_conditions=['Eigene numerische Kontexte, keine eingesetzten Allocatorreturns.','Akzeptierter Request nichtnegativ signed32 und <=Pool80 sowie unbekanntem LiveGlobalMax.','H84 und Pool8C44 sind stabile Standardkonfigurationsvorgaben, keine Livewerte.','Backing und Pointer-/Endarithmetik ohne32Bit-Wrap; exklusives Ende2^32 wird durch das eigene Zusatzprofil ausgeschlossen.','Gueltiger erfolgreicher Heapblock der angefragten Groesse ist eine Bedingung, keine ausgefuehrte oder bewiesene Heap-Rueckgabe.'];
report.antecedent_independently_reviewed={static_report_sha256:'aa02c67b9cf379a736656a00642f8349c69df954d749bfd50645cb2de33b3db5',author_summary_sha256:'9cd15ed08650fae5610130363ee5ac9c86d107608041f4e9fd3368712de22831',public_promotion_new_source:true};
return report;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_PPC NEUER_BELEG erforderlich');
 const target=out==='-'?null:path.resolve(out);
 if(target){const rel=path.relative(ROOT,target);if(!rel||rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel)||fs.existsSync(target))throw Error('Neuer Beleg nur im Projekt, kein Ueberschreiben');
 const parent=path.dirname(target);if(!fs.existsSync(parent))throw Error('Belegverzeichnis muss bestehen');
 const physical=path.relative(fs.realpathSync(ROOT),fs.realpathSync(parent));if(physical==='..'||physical.startsWith('..'+path.sep)||path.isAbsolute(physical))throw Error('Belegvorfahr ausserhalb Projekt');}
 const r=checkAllocatorContract(file);if(target)fs.writeFileSync(target,JSON.stringify(r,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,assertions:r.assertions,original_CPU_steps:0,ranges:Object.keys(r.ranges).length,scalar_contexts:r.numerical_checks.length,report_sha256:target?sha(fs.readFileSync(target)):null,hardware:false}));
}
