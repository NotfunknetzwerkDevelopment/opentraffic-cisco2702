import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork324} from './verify_preservation_3_325.mjs';
export function verifyWork325(root) {
 const prior=verifyWork324(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.325.json'));
 const digest='603d16bb037f2ffc0e938b952004d265b835bc157554d09da30329527f516cfa';if(sha256(raw)!==digest)throw Error('Manifest 3.325 geaendert');
 const commit='ba477009d642988a5c17dc1e9e57af3ded9d6acd',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let immutable=0;
 for(const row of JSON.parse(raw).files) {
  if(seen.has(row.path))throw Error('Doppelter 3.325-Pfad');seen.add(row.path);const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)){if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.325-Artefakt geaendert: '+row.path);immutable++;}
  else {const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische 3.325-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});}
 }
 if(seen.size!==18||immutable!==14||historical.length!==4)throw Error('Erhaltungsumfang 3.325');
 return {...prior,work_milestone:'3.326',work_3_325:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
