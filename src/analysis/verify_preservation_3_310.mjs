import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork308} from './verify_preservation_3_309.mjs';
export function verifyWork309(root) {
 const prior=verifyWork308(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.309.json'));
 const digest='9517f8ff444b1d7b6c3557dcb7466f5600c1f9df033732022f9a95d6b95b9df7';
 if(sha256(raw)!==digest)throw Error('Manifest 3.309 geändert');
 const commit='03290f92b77fc02471aac99079352bbb4479855f',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let immutable=0;
 for(const row of JSON.parse(raw).files) {
  if(seen.has(row.path))throw Error('Doppelter 3.309-Pfad');seen.add(row.path);
  const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)) {
   if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.309-Artefakt geändert: '+row.path);
   immutable++;
  } else {
   const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische 3.309-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});
  }
 }
 if(seen.size!==19||immutable!==15||historical.length!==4)throw Error('3.309-Erhaltungsumfang abweichend');
 return {...prior,work_milestone:'3.310',work_3_309:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,
  prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
