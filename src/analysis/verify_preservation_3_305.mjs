import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork303} from './verify_preservation_3_304.mjs';
export function verifyWork304(root) {
 const prior=verifyWork303(root),file=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.304.json'));
 const expected='054553317f6181f334732cb466b67bd90d29f4eb9db86210b317c53b5201aa5b';
 if(sha256(file)!==expected)throw Error('Manifest 3.304 geändert');
 const commit='06ebeb7b870dcad6e73db15562fb9dc760e0e51d',manifest=JSON.parse(file);
 const mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let unchanged=0;
 for(const row of manifest.files) {
  if(seen.has(row.path))throw Error('Doppelter 3.304-Pfad');seen.add(row.path);
  const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)) {
   if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('Artefakt 3.304 geändert: '+row.path);
   unchanged++;
  } else {
   const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)
    throw Error('Historische Dokumentbytes 3.304 fehlen: '+row.path);
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,
    current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});
  }
 }
 if(seen.size!==18||unchanged!==14||historical.length!==4)throw Error('Erhaltungsumfang 3.304 abweichend');
 return {...prior,work_milestone:'3.305',work_3_304:{manifest_sha256:expected,
  current_immutable_files_rehashed:unchanged,prior_document_versions_rehashed:historical,
  historical_commit:commit,mismatches:0}};
}
