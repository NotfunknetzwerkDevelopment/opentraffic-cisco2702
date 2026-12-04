import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork306} from './verify_preservation_3_307.mjs';
export function verifyWork307(root) {
 const prior=verifyWork306(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.307.json'));
 const digest='dcb8a7c953cc8f84533441af2fe0c2ac135a52b7be68a2d2fee617ad8d93a55e';
 if(sha256(raw)!==digest)throw Error('Manifest 3.307 geändert');
 const commit='14ac49d6bbf54a78c42f27b7e7990781adec7d01';
 const mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let immutable=0;
 for(const row of JSON.parse(raw).files) {
  if(seen.has(row.path))throw Error('Doppelter 3.307-Pfad');seen.add(row.path);
  const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)) {
   if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.307-Artefakt geändert: '+row.path);
   immutable++;
  } else {
   const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische 3.307-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});
  }
 }
 if(seen.size!==13||immutable!==9||historical.length!==4)throw Error('3.307-Erhaltungsumfang abweichend');
 return {...prior,work_milestone:'3.308',work_3_307:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,
  prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
