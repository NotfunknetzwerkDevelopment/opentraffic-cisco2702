import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork319} from './verify_preservation_3_320.mjs';
export function verifyWork320(root) {
 const prior=verifyWork319(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.320.json'));
 const digest='b1da40c91b4e2716bda519c0a4228cf4f94d98afdbeaeb3eccb304dc436d3dc1';if(sha256(raw)!==digest)throw Error('Manifest 3.320 geändert');
 const commit='10b55b63dea37a10c45d2fa6ba5f2b0be5f5f835',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let immutable=0;
 for(const row of JSON.parse(raw).files) {
  if(seen.has(row.path))throw Error('Doppelter 3.320-Pfad');seen.add(row.path);const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)){if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.320-Artefakt geändert: '+row.path);immutable++;}
  else {const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische 3.320-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});}
 }
 if(seen.size!==12||immutable!==8||historical.length!==4)throw Error('Erhaltungsumfang 3.320');
 return {...prior,work_milestone:'3.321',work_3_320:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
