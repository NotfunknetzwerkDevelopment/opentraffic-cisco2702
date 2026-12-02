import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork302} from './verify_preservation_3_303.mjs';
export function verifyWork303(root) {
 const prior=verifyWork302(root),file=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.303.json'));
 const expected='10c81355e7087641e711bb68563d21e0801429567e11179bd88667d38e42b400';
 if(sha256(file)!==expected)throw Error('Manifest3.303 geaendert');
 const commit='c03d6cdae84dca6f293fee28c00732e91edc6758',manifest=JSON.parse(file);
 const mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let unchanged=0;
 for(const row of manifest.files) {
  if(seen.has(row.path))throw Error('Doppelter3.303-Pfad');seen.add(row.path);
  const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)) {
   if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('Artefakt3.303 geaendert: '+row.path);
   unchanged++;
  } else {
   const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)
    throw Error('Historische Dokumentbytes3.303 fehlen: '+row.path);
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,
    current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});
  }
 }
 if(seen.size!==19||unchanged!==15||historical.length!==4)throw Error('Erhaltungsumfang3.303 abweichend');
 return {...prior,work_milestone:'3.304',work_3_303:{manifest_sha256:expected,
  current_immutable_files_rehashed:unchanged,prior_document_versions_rehashed:historical,
  historical_commit:commit,mismatches:0}};
}
