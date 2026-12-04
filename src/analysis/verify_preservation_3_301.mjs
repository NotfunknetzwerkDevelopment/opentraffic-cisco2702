/* Lesender Abgleich der exportierten Basis, ohne private Ursprungspfade. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
export const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
export function verifyPreservation(root) {
    const inventoryPath = 'evidence/export-inventory-3.300.json';
    const inventoryBytes = fs.readFileSync(path.join(root, inventoryPath));
    const inventory = JSON.parse(inventoryBytes);
    const seen = new Set();
    for (const row of inventory.files) {
        const relative = row.repository_path;
        if (seen.has(relative)) throw Error('Doppelter Inventarpfad: '+relative);
        seen.add(relative);
        const target = fs.realpathSync(path.join(root, relative));
        const rel = path.relative(fs.realpathSync(root), target);
        if (rel === '..' || rel.startsWith('..'+path.sep) || path.isAbsolute(rel))
            throw Error('Inventarpfad ausserhalb Repository');
        const bytes = fs.readFileSync(target);
        if (bytes.length !== row.bytes || sha256(bytes) !== row.sha256)
            throw Error('Eingefrorene Basis geaendert: '+relative);
    }
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'evidence/checkpoint-manifest-3.300.json')));
    const chain = JSON.parse(fs.readFileSync(path.join(root, 'evidence/checkpoint-chain-preservation-3.300.json')));
    const hashes = chain.checkpoints.map(c => c.manifest_sha256);
    if (seen.size !== 256 || manifest.version !== '3.300' || hashes.length !== 59 ||
        new Set(hashes).size !== 59 || hashes[0] !== manifest.previous_manifest_sha256)
        throw Error('Checkpointzaehlung oder Kettenbindung abweichend');
    return {
        ok: true, inventory_path: inventoryPath, inventory_sha256: sha256(inventoryBytes),
        snapshot_files_rehashed: seen.size, mismatches: 0,
        last_frozen_checkpoint: '3.300', frozen_checkpoint_count: 60,
        work_milestone: '3.301', new_full_checkpoint: false,
        original_inventory_metadata: {
            last_frozen_checkpoint: inventory.last_frozen_checkpoint,
            checkpoint_count: inventory.checkpoint_count,
            interpretation: 'Veraltete Felder im erhaltenen Original; 59 Vorgaenger plus Manifest3.300 ergeben60.'
        },
        scope: 'Laenge/SHA256 aller256 Exportdateien einschliesslich Archive; keine erneute Ausfuehrung historischer Tests.'
    };
}
