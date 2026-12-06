/* Nur lokale externe Quelltexte/ZIP prüfen. Kein Build, kein Sender/Command.
 * node audit_v7_rf_3_316.mjs EXTRAKT_ROOT QUELLARCHIV_ZIP NEUER_BELEG (oder -)
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork315} from './verify_preservation_3_316.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const INV='40a13cab7dfe1dca74d2063564ee2cb10eb9321cd9e70ab08cd45ad33a7d7b50',ZIP='af747559f56ac0e891442ab7943b55fe550d251d3646f27e946c4d47abfcef38',COMMIT='d87a75953857f809d5cd80ed3acd14bf9ebc39c0';
const PREFIX='mrvl_wlan_v7drv-master/',W='wlan-v7/',API=W+'driver/linux/ap8xLnxApi.c',FW=W+'driver/linux/ap8xLnxFwcmd.c',HOST=W+'core/incl/hostcmd.h',DOMAIN=W+'core/wlsys/domain.c';
export function auditV7(extracted,archive) {
 const before=verifyWork315(ROOT);let assertions=0;const check=(v,m)=>{assertions++;if(!v)throw Error(m);};
 const raw=fs.readFileSync(path.join(extracted,'source-inventory.json'));check(sha256(raw)===INV,'Unbekanntes Quelleninventar');const inv=JSON.parse(raw);
 const zip=fs.readFileSync(archive);check(zip.length===1056305&&sha256(zip)===ZIP,'Unbekanntes Quellarchiv');
 let eocd=-1;for(let p=zip.length-22;p>=Math.max(0,zip.length-65557);p--)if(zip.readUInt32LE(p)===0x06054b50&&p+22+zip.readUInt16LE(p+20)===zip.length){eocd=p;break;}
 check(eocd>=0&&zip.toString('utf8',eocd+22)===COMMIT,'ZIP-Kommentar abweichend');
 check(inv.archive_sha256===ZIP&&inv.commit_from_zip_comment===COMMIT,'Inventarherkunft abweichend');
 const texts=new Map(),bindings=[],seen=new Set();let total=0;
 for(const row of inv.files){const rel=row.path,absolute=path.resolve(extracted,rel),relative=path.relative(path.resolve(extracted),absolute);
  check(!seen.has(rel)&&relative!==''&&!relative.startsWith('..')&&!path.isAbsolute(relative),'Inventarpfad');seen.add(rel);
  const b=fs.readFileSync(absolute);check(b.length===row.bytes&&sha256(b)===row.sha256,'Externe Quelldatei geändert: '+rel);total+=b.length;
  bindings.push({path:rel,bytes:b.length,sha256:row.sha256});texts.set(rel.replace(PREFIX,''),b.toString('utf8'));
 }
 check(seen.size===153&&total===4755276,'Externer Umfang');
 const ranges=[];
 function range(file,first,last,label,patterns){const lines=texts.get(file)?.split(/\r?\n/);check(!!lines&&first>=1&&last<=lines.length,'Zeilenbereich '+label);
  const text=lines.slice(first-1,last).join('\n');for(const pattern of patterns)check(pattern.test(text),'Quellanker '+label+' '+pattern.source);
  ranges.push({path:PREFIX+file,first_line:first,last_line_inclusive:last,label,normalized_LF_sha256:sha256(Buffer.from(text))});return text;}
 range('Makefile.pub',1,9,'intended W8864 build',[/SOC=W8864/]);
 range(W+'Makefile',283,296,'conditional SOC definitions',[/W8864/,/-DSOC_W8764 -DSOC_W8864/]);
 range(HOST,60,73,'SUPERFLY define',[/#define\s+SUPERFLY\s+1/]);
 const flags=range(HOST,940,997,'width enums and conditional bitfields',[/CH_10_MHz_WIDTH\s+0x1/,/CH_20_MHz_WIDTH\s+0x2/,/CH_40_MHz_WIDTH\s+0x4/,/CH_80_MHz_WIDTH\s+0x5/,/FreqBand:\s*6/,/ChnlWidth:\s*5/,/ActPrimary:\s*3/,/Reserved:\s*18/,/UINT8\s+CurrentChannel/]);
 range(HOST,297,309,'external RF command identifier',[/HostCmd_CMD_SET_RF_CHANNEL\s+0x010a/]);
 range(API,2258,2284,'MIB width setter',[/case WL_PARAM_HTBANDWIDTH/,/case 1:[\s\S]*?ChnlWidth\s*=\s*CH_10_MHz_WIDTH/,/case 2:[\s\S]*?CH_20_MHz_WIDTH/,/case 3:[\s\S]*?CH_40_MHz_WIDTH/]);
 range(API,812,830,'frequency getter is ShadowMIB',[/ShadowMib802dot11/,/fwrq->m\s*=\s*PhyDSSSTable->CurrChan/]);
 range(API,3543,3568,'width getter is MIB data',[/Chanflag.ChnlWidth/,/case CH_10_MHz_WIDTH:[\s\S]*?\*param\s*=\s*1/]);
 const set=range(FW,2666,2721,'local channel serializer branch',[/#ifdef SOC_W8864/,/ChannelFlags.ChnlWidth\s*=\s*Chanflag.ChnlWidth/,/Chanflag.ChnlWidth == CH_AUTO_WIDTH/,/ChannelFlags.ChnlWidth = CH_40_MHz_WIDTH/,/ChannelFlags.ChnlWidth = CH_80_MHz_WIDTH/,/pCmd->Action\s*=\s*ENDIAN_SWAP16\(WL_SET\)/,/pCmd->Action\s*=\s*1;/,/wlexecuteCommand\(netdev, HostCmd_CMD_SET_RF_CHANNEL\)/]);
 range(FW,3424,3462,'completion and busy success boundaries',[/wlwaitForComplete\(netdev, 0x8000 \| cmd\)/,/if\(wlpptr->wlpd_p->inSendCmd == TRUE\)[\s\S]*?return SUCCESS/]);
 range(FW,3470,3501,'completion polls command identifier',[/intCode\s*=\s*ENDIAN_SWAP16\(wlpptr->pCmdBuf\[0\]\)/,/intCode != cmdCode/]);
 range(FW,3585,3601,'channel wrapper logs failure then returns success',[/if \(wlFwSetChannel/,/channel set failed/,/return SUCCESS/]);
 range(FW,636,665,'radio control fields not passive contract',[/RadioOn/,/Control\s*=\s*ENDIAN_SWAP16\(preamble\)/]);
 range(W+'driver/linux/ap8xLnxIntf.c',745,810,'combined TX RX AP initialization',[/wlTxRingInit/,/wlRxRingInit/,/WL_OP_MODE_AP/]);
 range(W+'driver/linux/ap8xLnxDesc.h',186,218,'conditional external descriptor',[/PktLen/,/pPhysBuffData/,/pPhysNext/,/RxControl/,/pSkBuff/]);
 range(W+'driver/linux/ap8xLnxDesc.c',242,255,'external coherent allocation',[/pci_alloc_consistent/]);
 range(W+'driver/linux/ap8xLnxDesc.c',298,311,'external initial RX mapping',[/pci_map_single/,/PCI_DMA_FROMDEVICE/]);
 range(W+'driver/linux/ap8xLnxRecv.c',113,164,'conditional ZERO_COPY unmap',[/RxControl ==\s*EAGLE_RXD_CTRL_DMA_OWN/,/#ifdef ZERO_COPY_RX/,/pci_unmap_single/,/PCI_DMA_FROMDEVICE/]);
 range(W+'driver/linux/ap8xLnxRecv.c',300,336,'replenish mapping and ownership handoff',[/PCI_DMA_BIDIRECTIONAL/,/EAGLE_RXD_CTRL_DRIVER_OWN/]);
 range(W+'Makefile',62,72,'optional SSU build default',[/BUILD_SSU_SUPPORT\s*=\s*0/]);
 range(API,6921,6938,'SSU dump also clears memory',[/if \(dump\)/,/for \(i=0; i<2048; i\+\+\) pSsuPci\[i\] = 0/]);
 range(W+'driver/linux/ap8xLnxRecv.c',125,139,'A600 latency use only',[/DMA latency/,/0xa600/]);
 const channelText=range(DOMAIN,184,350,'channel table isolated from power table',[/static DOMAIN IEEERegionChannel/,/DOMAIN_CODE_ETSI/,/DOMAIN_CODE_ALL/]);
 const clean=channelText.replace(/\/\*[\s\S]*?\*\//g,''),lists={};
 for(const kind of ['ETSI','ALL']){const found=[...clean.matchAll(new RegExp('\\{DOMAIN_CODE_'+kind+',\\s*\\{([\\s\\S]*?)\\}\\}','g'))];
  check(found.length===(kind==='ETSI'?2:1),'Domaintabellen '+kind);lists[kind]=found.map(m=>[...m[1].matchAll(/\b\d+\b/g)].map(x=>Number(x[0])).filter(v=>v>=30));}
 check(lists.ETSI[0].includes(140)&&Math.max(...lists.ETSI[0])===140,'ETSI DFS channels');
 check(JSON.stringify(lists.ETSI[1])===JSON.stringify([36,40,44,48]),'ETSI nonDFS channels');
 check(!lists.ALL[0].includes(180)&&[183,184,185,187,188,189].every(n=>lists.ALL[0].includes(n)),'ALL channel numbers, no frequency inference');
 const macros={};for(const name of ['CH_AUTO_WIDTH','CH_10_MHz_WIDTH','CH_20_MHz_WIDTH','CH_40_MHz_WIDTH','CH_80_MHz_WIDTH']){
  const m=flags.match(new RegExp('#define\\s+'+name+'\\s+(0x[0-9a-f]+|[0-9]+)','i'));check(!!m,'Macro '+name);macros[name]=Number(m[1]);}
 const branchCases=[];for(const band of [1,4])for(const requested of [0,1,2,4,5]){
  const local=requested===macros.CH_AUTO_WIDTH?(band===1?macros.CH_40_MHz_WIDTH:macros.CH_80_MHz_WIDTH):requested;
  check(requested!==1||local===1,'Own scalar branch control preserves width1');branchCases.push({FreqBand:band,requested_width:requested,local_output_width:local,C_driver_executed:false,wire_bytes_generated:false});}
 check(set.indexOf('pCmd->Action = 1')>set.indexOf('ENDIAN_SWAP16(WL_SET)'),'Late raw Action assignment');
 const after=verifyWork315(ROOT);if(JSON.stringify(after)!==JSON.stringify(before))throw Error('Basis geändert');
 if(assertions!==419||ranges.length!==23||branchCases.length!==10)throw Error('Fester Auditumfang 3.316 abweichend');
 const sourceFiles=['src/analysis/audit_v7_rf_3_316.mjs','src/analysis/verify_preservation_3_316.mjs'];
 return {ok:true,work_milestone:'3.316',created_utc:new Date().toISOString(),hardware_access:false,network_access:false,
  provenance:{inventory_sha256:INV,archive_sha256:ZIP,archive_bytes:zip.length,archive_freshly_rehashed:true,ZIP_comment_commit:COMMIT,ZIP_comment_freshly_checked:true,remote_commit_verified:false},
  external_files_verified:seen.size,external_total_bytes:total,external_selected_files:bindings.filter(b=>ranges.some(r=>r.path===b.path)||b.path===PREFIX+DOMAIN),ranges,
  width_macros:macros,source_branch_controls:branchCases,channel_number_tables:lists,assertions,
  source_findings:{external_10MHz_host_path_present:true,SOC_W8864_branch_bound:true,local_auto_only_override:true,
   getter_is_effective_RF_readback:false,channel_wrapper_success_proves_firmware_acceptance:false,
   raw_Action_late_assignment_present:true,compiler_bitfield_wire_layout_verified:false,Cisco_ABI_identity_verified:false,
   passive_RX_only_contract_proven:false,SSU_dump_is_read_only:false,external_DMA_layout_is_Cisco_D80:false,RF5900_supported_proven:false,physical_sample_clock_proven:false},
  driver_compiled_or_executed:false,kernel_or_hardware_command_executed:false,wire_command_bytes_generated:false,RF_reception_proven:false,
  preservation:after,source_sha256:Object.fromEntries(sourceFiles.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))])),
  limits:['Externe lokale Softwarequelle, keine Cisco-Firmware-/RF-Unterstützungszusage. Nur Quelltext und eigene skalare Branchrechnung.',
   'Buildsymbole/Bitfelder/Packing/Endianness werden statisch beschrieben, keine Wire-ABI oder lauffähiger Driverbuild geprüft.',
   'Inventar und Quellarchiv frisch gehasht; Commit stammt aus lokalem ZIP-Kommentar, kein Remoteabruf.',
   'Keine fertigen Firmwarecommandbytes, Radio-/Kanaländerung, SSU-Ausführung oder Capture-/Leasemöglichkeit erzeugt.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[root,zip,out]=process.argv.slice(2);if(process.argv.length!==5||!root||!zip||!out)throw Error('EXTRAKT_ROOT QUELLARCHIV_ZIP NEUER_BELEG erforderlich');if(out!=='-'&&fs.existsSync(out))throw Error('Vorhandenen Beleg erhalten');
 const r=auditV7(root,zip);if(out!=='-')fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,files:r.external_files_verified,ranges:r.ranges.length,source_branch_controls:r.source_branch_controls.length,assertions:r.assertions,hardware:false}));
}
