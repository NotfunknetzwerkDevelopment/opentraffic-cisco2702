import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork344} from './verify_preservation_3_346.mjs';
export function verifyWork347(root){
 const prior=verifyWork344(root),manifestPath='evidence/offline-manifest-3.347.json',raw=fs.readFileSync(path.join(root,manifestPath));
 const digest='14175c49f3a8918190f945cf5afd2370f4dfc4ad307faf678e3b58bc9c5354a4';
 if(sha256(raw)!==digest)throw Error('Manifest3.347 geaendert');
 const commit='3cab2b7d7d5d3ef3af26c6e17947390d07ea1e74',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const readHistorical=p=>{const r=spawnSync('git',['show',commit+':'+p],{cwd:root,windowsHide:true,maxBuffer:1024*1024});if(r.error||r.status!==0||!Buffer.isBuffer(r.stdout))throw Error('Historische3.347-Bytes fehlen: '+p);return r.stdout;};
 const committedManifest=readHistorical(manifestPath);if(committedManifest.length!==raw.length||sha256(committedManifest)!==digest)throw Error('Manifest3.347 passt nicht zum historischen Commit');
 let immutable=0;const seen=new Set(),historical=[];
 for(const row of JSON.parse(raw).files){
  if(seen.has(row.path))throw Error('Doppelter3.347-Pfad');seen.add(row.path);const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)){if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.347-Artefakt geaendert: '+row.path);immutable++;}
  else{const previous=readHistorical(row.path);if(previous.length!==row.bytes||sha256(previous)!==row.sha256)throw Error('Historische3.347-Dokumentbytes fehlen: '+row.path);
   const currentSHA=sha256(current);historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:currentSHA,current_matches_historical:currentSHA===row.sha256});}
 }
 if(seen.size!==53||immutable!==49||historical.length!==4)throw Error('Erhaltungsumfang3.347');
 return{...prior,work_milestone:'3.348',work_3_347:{manifest_sha256:digest,manifest_at_historical_commit_rehashed:true,current_immutable_files_rehashed:immutable,prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
