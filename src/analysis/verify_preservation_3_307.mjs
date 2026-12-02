import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork305} from './verify_preservation_3_306.mjs';
export function verifyWork306(root) {
 const prior=verifyWork305(root),file=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.306.json'));
 const expected='cc220ed681b452bce55e7e3bbba9423f12e287e99283558d1afbab1029390591';
 if(sha256(file)!==expected)throw Error('Manifest 3.306 geändert');
 const commit='896de0f6d5e9c5664a90c157c2449183d42286cb',manifest=JSON.parse(file);
 const mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let unchanged=0;
 for(const row of manifest.files) {
  if(seen.has(row.path))throw Error('Doppelter 3.306-Pfad');seen.add(row.path);
  const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)) {
   if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('Artefakt 3.306 geändert: '+row.path);
   unchanged++;
  } else {
   const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)
    throw Error('Historische Dokumentbytes 3.306 fehlen: '+row.path);
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,
    current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});
  }
 }
 if(seen.size!==15||unchanged!==11||historical.length!==4)throw Error('Erhaltungsumfang 3.306 abweichend');
 return {...prior,work_milestone:'3.307',work_3_306:{manifest_sha256:expected,
  current_immutable_files_rehashed:unchanged,prior_document_versions_rehashed:historical,
  historical_commit:commit,mismatches:0}};
}
