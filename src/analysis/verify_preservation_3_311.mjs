import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork309} from './verify_preservation_3_310.mjs';
export function verifyWork310(root) {
 const prior=verifyWork309(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.310.json'));
 const digest='862163e7c100363b4780ddeb3b37fca67938f5747d534d81e5b3c7f10b31a336';
 if(sha256(raw)!==digest)throw Error('Manifest 3.310 geändert');
 const commit='6192de7159b378c2e71a3693e89f18a636bdad23',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let immutable=0;
 for(const row of JSON.parse(raw).files) {
  if(seen.has(row.path))throw Error('Doppelter 3.310-Pfad');seen.add(row.path);
  const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)) {
   if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.310-Artefakt geändert: '+row.path);
   immutable++;
  } else {
   const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische 3.310-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});
  }
 }
 if(seen.size!==28||immutable!==24||historical.length!==4)throw Error('3.310-Erhaltungsumfang abweichend');
 return {...prior,work_milestone:'3.311',work_3_310:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,
  prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
