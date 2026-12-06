import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork337} from './verify_preservation_3_340.mjs';
export function verifyWork340(root){
 const prior=verifyWork337(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.340.json'));
 const digest='97c23cb29504e8f42aff248beff07d864681ef3d5baadc719aa5c1fcc8e5011f';
 if(sha256(raw)!==digest)throw Error('Manifest3.340 geaendert');
 const commit='03f27143a542ce21c69653621ac3cbf2f0b9d6b4',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 let immutable=0;const seen=new Set(),historical=[];
 for(const row of JSON.parse(raw).files){
  if(seen.has(row.path))throw Error('Doppelter3.340-Pfad');seen.add(row.path);
  const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)){if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.340-Artefakt geaendert: '+row.path);immutable++;}
  else{const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische3.340-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});}
 }
 if(seen.size!==44||immutable!==40||historical.length!==4)throw Error('Erhaltungsumfang3.340');
 return {...prior,work_milestone:'3.341',work_3_340:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
