/* Nur hashgebundene eigene Archivquellen; keine Extraktion oder Hardware. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {inflateRawSync} from 'node:zlib';
import {sha256} from './verify_preservation_3_301.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
export function auditNominalProvenance() {
    const archive='archive/OpenTraffic-Nativer-Kombinationstest-3.300.zip';
    const inventory=JSON.parse(fs.readFileSync(path.join(root,'evidence/export-inventory-3.300.json')));
    const row=inventory.files.find(r=>r.repository_path===archive), bytes=fs.readFileSync(path.join(root,archive));
    if(!row||bytes.length!==row.bytes||sha256(bytes)!==row.sha256)throw Error('Archivbindung abweichend');
    const expected={
        'firmware-draft-2.27/notfunk_ofdm_rx.c':'8e479f3313542681c3711e1ea29c1096b5e414beaaa33140456561d94d7458d6',
        'firmware-draft-2.27/notfunk_ofdm_rx.h':'a3bbfe9673d968469bf1f4ecf969d5b0b09531ad4e5f2f12b30d0a18431b86ba',
        'firmware-draft-2.27/notfunk_sbc_snapshot.c':'e89c421593638d0598f6fca711685f0403345bada0ff29957f255ae45317f9e8',
        'firmware-draft-2.27/notfunk_sbc_snapshot.h':'5bcecc9cfb0e6fc47e5c56c4e595913e66a79d5e43b8d90097316126068ed4ff'
    };
    let end=bytes.length-22;
    while(end>=Math.max(0,bytes.length-65557)&&bytes.readUInt32LE(end)!==0x06054b50)end--;
    if(end<0||bytes.readUInt32LE(end)!==0x06054b50)throw Error('ZIP-Ende fehlt');
    const source={};let at=bytes.readUInt32LE(end+16);
    for(let i=0;i<bytes.readUInt16LE(end+10);i++) {
        if(bytes.readUInt32LE(at)!==0x02014b50)throw Error('ZIP-Zentralverzeichnis abweichend');
        const length=bytes.readUInt16LE(at+28), extra=bytes.readUInt16LE(at+30), comment=bytes.readUInt16LE(at+32);
        const name=bytes.toString('utf8',at+46,at+46+length);
        if(Object.hasOwn(expected,name)) {
            if(Object.hasOwn(source,name))throw Error('Doppeltes Archivmitglied');
            const method=bytes.readUInt16LE(at+10), compressed=bytes.readUInt32LE(at+20), rawSize=bytes.readUInt32LE(at+24);
            const local=bytes.readUInt32LE(at+42);
            if(bytes.readUInt32LE(local)!==0x04034b50||rawSize>2*1024*1024)throw Error('ZIP-Mitglied abweichend');
            const begin=local+30+bytes.readUInt16LE(local+26)+bytes.readUInt16LE(local+28);
            const data=bytes.subarray(begin,begin+compressed);
            const raw=method===0?data:method===8?inflateRawSync(data,{maxOutputLength:2*1024*1024}):null;
            if(!raw||raw.length!==rawSize||sha256(raw)!==expected[name])throw Error('Archivquellhash abweichend: '+name);
            source[name]=raw.toString('utf8');
        }
        at+=46+length+extra+comment;
    }
    if(Object.keys(source).length!==4)throw Error('Quellumfang abweichend');
    const ofdm=source['firmware-draft-2.27/notfunk_ofdm_rx.c'],sbc=source['firmware-draft-2.27/notfunk_sbc_snapshot.c'];
    const anchors={
        ofdm_nominal_rate:'packet->nominal_sample_rate_sps = sample_rate;',
        ofdm_rate_scaled:'signal.rate_mbps_at_20mhz * ((double)sample_rate / 20000000.0)',
        ofdm_CFO_scaled:'ws->omega * sample_rate / (2.0 * NF_PI)',
        ofdm_RF_flag_zero:'packet->physical_rf_origin_proven = 0;',
        ofdm_clock_flag_zero:'packet->physical_sample_clock_calibrated = 0;',
        ofdm_only_nominal_10_20:'nominal_sample_rate_sps != 10000000 && nominal_sample_rate_sps != 20000000',
        sbc_zero_initialized:'struct nf_sbc_view candidate = {0};',
        sbc_frequency_raw:'candidate.center_frequency_field_raw = sbc_u32le(snapshot + 0x38);',
        sbc_rate_nominal:'candidate.nominal_group_rate_sps = sbc_u32le(snapshot + 0x3C);',
        sbc_tick_nominal:'candidate.nominal_stream_tick_rate = sbc_u32le(snapshot + 0x44);',
        sbc_CRC_only:'candidate.crc16_valid = 1u;'
    };
    for(const [name,text] of Object.entries(anchors))
        if(!(name.startsWith('ofdm_')?ofdm:sbc).includes(text))throw Error('Quellanker fehlt: '+name);
    return {ok:true,work_milestone:'3.302',hardware_access:false,mode:'hash_bound_static_source_audit',
        archive,archive_sha256:row.sha256,members_sha256:expected,member_hash_checks:4,
        static_anchor_checks:Object.keys(anchors).length,anchors:Object.keys(anchors),
        new_OFDM_decoder_execution:false,RF_origin_proven:false,physical_sample_clock_calibrated:false,
        conclusion:'Nominelle Rate/CFO und SBC-Headerfelder erzeugen keine physische Herkunft oder Taktkalibrierung.',
        limits:'Statische Quellbindungen; kein neuer IQ-Decodierlauf und keine RF-/Taktmessung.'};
}
