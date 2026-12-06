/* Offline-CLI: ein eigenes OTSH-Record, bekannte eigene C-API nur im Modell. */
import fs from 'node:fs';
import {ReplayError,MAX_RECORD_BYTES,localPath,repositoryFilePath,readBoundedLocal,loadReplayELF,replayRecord} from './snapshot_record_3_311.mjs';
function outputPath(file) {
 const p=repositoryFilePath(file);
 try {fs.lstatSync(p);throw new ReplayError('io','new_output_in_repository_required');}
 catch(e){if(e instanceof ReplayError)throw e;if(e.code!=='ENOENT')throw new ReplayError('io','output_path_failed');}
 return p;
}
try {
 const args=process.argv.slice(2),o={};
 if(args.length===1&&args[0]==='--help')process.stdout.write('Eigenes OTSH-Record offline dekodieren:\nnode replay_snapshot_3_311.mjs --elf EIGENES_ELF --input RECORD --out NEUE_JSON_DATEI_ODER_MINUS\nNur lokale Dateien im Repository, keine Hardware und kein Livebesitz.\n');
 else {
 for(let i=0;i<args.length;i+=2){if(!['--elf','--input','--out'].includes(args[i])||!args[i+1]||o[args[i]])throw new ReplayError('usage','expected_elf_input_out');o[args[i]]=args[i+1];}
 if(!o['--elf']||!o['--input']||!o['--out'])throw new ReplayError('usage','expected_elf_input_out');
 // Geräte-/Netzpfade vor Dateizugriffen ablehnen; ausschließlich lokale Dateien.
 localPath(o['--input']);localPath(o['--elf']);const out=o['--out']==='-'?null:outputPath(o['--out']);
 const bytes=readBoundedLocal(o['--input'],MAX_RECORD_BYTES),elf=loadReplayELF(o['--elf']),result=replayRecord(bytes,elf);
 const text=JSON.stringify(result,null,2)+'\n';
 if(out)fs.writeFileSync(out,text,{flag:'wx'});else process.stdout.write(text);
 }
} catch(e) {
 const error=e instanceof ReplayError?e:new ReplayError('internal','unexpected_error');
 const status=error.stage==='decode'?1:['model','artifact','internal'].includes(error.stage)?3:2;
 process.stderr.write(JSON.stringify({ok:false,stage:error.stage,error:error.code,...(error.c_status===null?{}:{c_status:error.c_status})})+'\n');process.exitCode=status;
}
