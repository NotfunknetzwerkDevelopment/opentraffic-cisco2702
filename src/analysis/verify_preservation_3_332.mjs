import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork330} from './verify_preservation_3_331.mjs';
export function verifyWork331(root){
 const prior=verifyWork330(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.331.json'));
 const digest='7cd2aa381374e310c40dcf5b888560243ae88a3dc8c2b5bbdec636449e8ea78c';
 if(sha256(raw)!==digest)throw Error('Manifest3.331 geaendert');
 const commit='61d296dc8a0ec737ac32bf49b81718d15deb7f65',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let immutable=0;
 for(const row of JSON.parse(raw).files){
  if(seen.has(row.path))throw Error('Doppelter3.331-Pfad');seen.add(row.path);
  const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)){if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.331-Artefakt geaendert: '+row.path);immutable++;}
  else{const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische3.331-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});}
 }
 if(seen.size!==20||immutable!==16||historical.length!==4)throw Error('Erhaltungsumfang3.331');
 return {...prior,work_milestone:'3.332',work_3_331:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
