/* Neues explizites Offlinefrontend; altes OTSH-/Replayformat bleibt unveraendert. */
import fs from 'node:fs';
import{ReplayError,MAX_RECORD_BYTES,localPath,repositoryFilePath,readBoundedLocal,loadReplayELF}from'./snapshot_record_3_311.mjs';
import{PDU_PROFILE,loadPduELF,replayPduRecord}from'./pdu_record_replay_3_327.mjs';
function outputPath(file){const p=repositoryFilePath(file);try{fs.lstatSync(p);throw new ReplayError('io','new_output_in_repository_required');}
 catch(e){if(e instanceof ReplayError)throw e;if(e.code!=='ENOENT')throw new ReplayError('io','output_path_failed');}return p;}
try {
 const args=process.argv.slice(2),o={};
 if(args.length===1&&args[0]==='--help')process.stdout.write('OTSH-Record und expliziten ITS-Rohkopf offline dekodieren:\nnode replay_snapshot_pdu_3_327.mjs --elf SNAPSHOT_ELF --pdu-elf PDU_ELF --pdu-profile cdd-1.3.1-uper --input RECORD --out NEUE_JSON_DATEI_ODER_MINUS\nNur lokale Dateien im Repository. Rohfelder ohne Body-/Authentizitaetspruefung.\n');
 else {
  const required=['--elf','--pdu-elf','--pdu-profile','--input','--out'];for(let i=0;i<args.length;i+=2){if(!required.includes(args[i])||!args[i+1]||o[args[i]])throw new ReplayError('usage','expected_elf_pdu_profile_input_out');o[args[i]]=args[i+1];}
  if(required.some(k=>!o[k]))throw new ReplayError('usage','expected_elf_pdu_profile_input_out');if(o['--pdu-profile']!==PDU_PROFILE)throw new ReplayError('usage','explicit_pdu_profile_required');
  localPath(o['--input']);localPath(o['--elf']);localPath(o['--pdu-elf']);const out=o['--out']==='-'?null:outputPath(o['--out']);
  const bytes=readBoundedLocal(o['--input'],MAX_RECORD_BYTES),snapshot=loadReplayELF(o['--elf']),pdu=loadPduELF(o['--pdu-elf']),result=replayPduRecord(bytes,snapshot,pdu,o['--pdu-profile']);
  const text=JSON.stringify(result,null,2)+'\n';if(out)fs.writeFileSync(out,text,{flag:'wx'});else process.stdout.write(text);
 }
}catch(e){const error=e instanceof ReplayError?e:new ReplayError('internal','unexpected_error');
 const status=['decode','its_pdu'].includes(error.stage)?1:['model','artifact','internal'].includes(error.stage)?3:2;
 process.stderr.write(JSON.stringify({ok:false,stage:error.stage,error:error.code,...(error.c_status===null?{}:{c_status:error.c_status})})+'\n');process.exitCode=status;}
