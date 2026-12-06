import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork301} from './verify_preservation_3_302.mjs';
export function verifyWork302(root) {
    const prior=verifyWork301(root);
    const file=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.302.json'));
    const expected='d0c2ba6204e1dcf7d423dc9572f1c3f0f06402e8dc1e720f134f63af3bdfcf18';
    if(sha256(file)!==expected)throw Error('Manifest3.302 geaendert');
    const commit='da02d2194d102bbb8af12662c18ec71e340e2d5e',manifest=JSON.parse(file);
    const mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
    const seen=new Set(),historical=[];let unchanged=0;
    for(const row of manifest.files) {
        if(seen.has(row.path))throw Error('Doppelter3.302-Pfad');seen.add(row.path);
        const current=fs.readFileSync(path.join(root,row.path));
        if(!mutable.has(row.path)) {
            if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('Artefakt3.302 geaendert: '+row.path);
            unchanged++;
        } else {
            const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
            if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)
                throw Error('Historische Dokumentbytes3.302 fehlen: '+row.path);
            historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,
                current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});
        }
    }
    if(seen.size!==31||unchanged!==27||historical.length!==4)throw Error('Erhaltungsumfang3.302 abweichend');
    return {...prior,work_milestone:'3.303',work_3_302:{manifest_sha256:expected,
        current_immutable_files_rehashed:unchanged,prior_document_versions_rehashed:historical,
        historical_commit:commit,mismatches:0}};
}
