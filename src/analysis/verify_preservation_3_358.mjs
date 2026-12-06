import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork356} from './verify_preservation_3_357.mjs';
export function verifyWork357(root){
 const prior=verifyWork356(root),manifestPath='evidence/offline-manifest-3.357.json',raw=fs.readFileSync(path.join(root,manifestPath));
 const digest='7c57204f6a11d86d8d7b870ae11df234de8049b519c5fde51ff609f1450a8c2a';
 if(sha256(raw)!==digest)throw Error('Manifest3.357 geaendert');
 const commit='e345a470289a6a3522287a0ea8b7701768d48c66',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const readHistorical=p=>{const r=spawnSync('git',['show',commit+':'+p],{cwd:root,windowsHide:true,maxBuffer:1024*1024});if(r.error||r.status!==0||!Buffer.isBuffer(r.stdout))throw Error('Historische3.357-Bytes fehlen: '+p);return r.stdout;};
 const committedManifest=readHistorical(manifestPath);if(committedManifest.length!==raw.length||sha256(committedManifest)!==digest)throw Error('Manifest3.357 passt nicht zum historischen Commit');
 let immutable=0;const seen=new Set(),historical=[];
 for(const row of JSON.parse(raw).files){
  if(seen.has(row.path))throw Error('Doppelter3.357-Pfad');seen.add(row.path);const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)){if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.357-Artefakt geaendert: '+row.path);immutable++;}
  else{const previous=readHistorical(row.path);if(previous.length!==row.bytes||sha256(previous)!==row.sha256)throw Error('Historische3.357-Dokumentbytes fehlen: '+row.path);
   const currentSHA=sha256(current);historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:currentSHA,current_matches_historical:currentSHA===row.sha256});}
 }
 if(seen.size!==25||immutable!==21||historical.length!==4)throw Error('Erhaltungsumfang3.357');
 return{...prior,work_milestone:'3.358',work_3_357:{manifest_sha256:digest,manifest_at_historical_commit_rehashed:true,current_immutable_files_rehashed:immutable,prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
