import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {sha256,verifyPreservation} from './verify_preservation_3_301.mjs';
export function verifyWork301(root) {
    const baseline=verifyPreservation(root);
    const bytes=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.301.json'));
    const expected='799580bbbc58f8569e0e4a48c0057baf30ce4799494566fab8fdea8c95ef7931';
    if(sha256(bytes)!==expected)throw Error('Manifest3.301 geaendert');
    const manifest=JSON.parse(bytes), commit='8c9e6a48a4bcee65f84b5a577de372b43a2655c8';
    const mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
    const seen=new Set(), historical=[];let unchanged=0;
    for(const row of manifest.files) {
        if(seen.has(row.path))throw Error('Doppelter3.301-Pfad');seen.add(row.path);
        const current=fs.readFileSync(path.join(root,row.path));
        if(!mutable.has(row.path)) {
            if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('Artefakt3.301 geaendert: '+row.path);
            unchanged++;
        } else {
            const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
            if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)
                throw Error('Historische Dokumentbytes nicht erhalten: '+row.path);
            historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,
                current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});
        }
    }
    if(seen.size!==26||unchanged!==22||historical.length!==4)throw Error('Erhaltungsumfang3.301 abweichend');
    return {...baseline,work_milestone:'3.302',work_3_301:{manifest_sha256:expected,
        current_immutable_files_rehashed:unchanged,prior_document_versions_rehashed:historical,
        historical_commit:commit,mismatches:0}};
}
