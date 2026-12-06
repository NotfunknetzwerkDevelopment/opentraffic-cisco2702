import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { sha256 } from './verify_preservation_3_301.mjs';
import { verifyWork357 } from './verify_preservation_3_358.mjs';

// Ausschließlich lesende Erweiterung der erhaltenen Manifest-/Exportkette.
// Historische Dokumentstände kommen aus dem gepinnten Commit; die vier aktuellen
// Dokumente dürfen weiterentwickelt werden. Kein historischer Test wird gestartet.
export function verifyWork358(root) {
  const prior = verifyWork357(root);
  const manifestPath = 'evidence/offline-manifest-3.358.json';
  const raw = fs.readFileSync(path.join(root, manifestPath));
  const digest = '8d4b9c7714d3a476fa6766bcfdb30a470608d7dc26631f916f99af001f676bf2';
  const commit = '8759ca33468faa3dae77ea14c446a564fb25d3d6';
  if (sha256(raw) !== digest) throw Error('Manifest3.358 geaendert');
  const mutable = new Set(['AGENTS.md', 'README.md', 'docs/STATUS.md', 'docs/PROGRESS.md']);
  const readHistorical = p => {
    const result = spawnSync('git', ['show', commit + ':' + p], {
      cwd: root, windowsHide: true, maxBuffer: 1024 * 1024
    });
    if (result.error || result.status !== 0 || !Buffer.isBuffer(result.stdout))
      throw Error('Historische3.358-Bytes fehlen: ' + p);
    return result.stdout;
  };
  const committedManifest = readHistorical(manifestPath);
  if (committedManifest.length !== raw.length || sha256(committedManifest) !== digest)
    throw Error('Manifest3.358 passt nicht zum historischen Commit');
  const manifest = JSON.parse(raw);
  if (manifest.schema !== 'notfunk.offline-manifest.3.358' || manifest.member_count !== 19)
    throw Error('Manifestmetadaten3.358 abweichend');
  let immutable = 0, memberBytes = 0;
  const seen = new Set(), historical = [];
  for (const row of manifest.files) {
    if (seen.has(row.path)) throw Error('Doppelter3.358-Pfad');
    seen.add(row.path);
    memberBytes += row.bytes;
    const current = fs.readFileSync(path.join(root, row.path));
    if (!mutable.has(row.path)) {
      if (current.length !== row.bytes || sha256(current) !== row.sha256)
        throw Error('3.358-Artefakt geaendert: ' + row.path);
      immutable++;
    } else {
      const previous = readHistorical(row.path);
      if (previous.length !== row.bytes || sha256(previous) !== row.sha256)
        throw Error('Historische3.358-Dokumentbytes fehlen: ' + row.path);
      const currentSHA = sha256(current);
      historical.push({ path: row.path, git_commit: commit,
        historical_sha256: row.sha256, current_sha256: currentSHA,
        current_matches_historical: currentSHA === row.sha256 });
    }
  }
  if (seen.size !== 19 || immutable !== 15 || historical.length !== 4
      || memberBytes !== manifest.total_member_bytes)
    throw Error('Erhaltungsumfang3.358');
  const policyPins = [
    ['.gitignore', '51ee5ffb09a4f2d0abe1066b2f130c08ba23dbfc0d621e8da0024c5c0a998c6a'],
    ['.gitattributes', '62febf684335365d2db308218e89c49ca13ea9a01e87b2d1c0800731a67a460e']
  ];
  const policies = policyPins.map(([file, hash]) => {
    const current = fs.readFileSync(path.join(root, file)), previous = readHistorical(file);
    if (sha256(current) !== hash || sha256(previous) !== hash || current.length !== previous.length)
      throw Error('Erhaltene Git-Dateiregeln geaendert: ' + file);
    return { path: file, sha256: hash, unchanged: true, historical_commit: commit };
  });
  if (prior.frozen_checkpoint_count !== 60 || prior.snapshot_files_rehashed !== 256
      || prior.last_frozen_checkpoint !== '3.300' || prior.mismatches !== 0)
    throw Error('Erhaltene Checkpoint-/Exportkette abweichend');
  return { ...prior, work_milestone: '3.359', policy_files: policies,
    work_3_358: { manifest_sha256: digest, manifest_at_historical_commit_rehashed: true,
      member_count: seen.size, total_member_bytes: memberBytes,
      current_immutable_files_rehashed: immutable,
      prior_document_versions_rehashed: historical,
      historical_commit: commit, mismatches: 0 } };
}
