import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork317} from './verify_preservation_3_318.mjs';
export function verifyWork318(root) {
 const prior=verifyWork317(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.318.json'));
 const digest='678c9cf495b268c025950fe0af6abff42ad06476bb45a8b706e541be4f22d919';if(sha256(raw)!==digest)throw Error('Manifest 3.318 geändert');
 const commit='7addc8ce10206ecb193af51f778a8de4465a44d3',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let immutable=0;
 for(const row of JSON.parse(raw).files) {
  if(seen.has(row.path))throw Error('Doppelter 3.318-Pfad');seen.add(row.path);const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)){if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.318-Artefakt geändert: '+row.path);immutable++;}
  else {const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische 3.318-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});}
 }
 if(seen.size!==11||immutable!==7||historical.length!==4)throw Error('Erhaltungsumfang 3.318');
 return {...prior,work_milestone:'3.319',work_3_318:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
