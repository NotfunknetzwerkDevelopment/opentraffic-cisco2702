import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork304} from './verify_preservation_3_305.mjs';
export function verifyWork305(root) {
 const prior=verifyWork304(root),file=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.305.json'));
 const expected='d70ce1ae6019c248f76e740e71c13f5b83cd7e9d07122983f3e6b26c09b9853f';
 if(sha256(file)!==expected)throw Error('Manifest 3.305 geändert');
 const commit='3c4530084d33912da623686b81a4bf72cc53aea5',manifest=JSON.parse(file);
 const mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let unchanged=0;
 for(const row of manifest.files) {
  if(seen.has(row.path))throw Error('Doppelter 3.305-Pfad');seen.add(row.path);
  const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)) {
   if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('Artefakt 3.305 geändert: '+row.path);
   unchanged++;
  } else {
   const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)
    throw Error('Historische Dokumentbytes 3.305 fehlen: '+row.path);
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,
    current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});
  }
 }
 if(seen.size!==17||unchanged!==13||historical.length!==4)throw Error('Erhaltungsumfang 3.305 abweichend');
 return {...prior,work_milestone:'3.306',work_3_305:{manifest_sha256:expected,
  current_immutable_files_rehashed:unchanged,prior_document_versions_rehashed:historical,
  historical_commit:commit,mismatches:0}};
}
