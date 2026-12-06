"""Beide eigenen RX-C-Selbsttests in ein neues lokales Diagnoseimage verlinken."""
from pathlib import Path
from hashlib import sha256
from datetime import datetime, timezone
import json
from probe_powerpc_compiler_2_26 import ZIG
from build_boot_application_3_72 import build

ROOT = Path(__file__).resolve().parent


def digest(p):
    return sha256(p.read_bytes()).hexdigest()


def main():
    result_dir = ROOT / 'firmware-draft-3.278'
    result_dir.mkdir(exist_ok=True)
    report_path = result_dir / 'combined-build-binding-3.278.json'
    if report_path.exists() or (ROOT / 'firmware-draft-3.277').exists():
        raise FileExistsError('Vorhandene Artefakte nicht ueberschreiben')
    old_path = ROOT / 'firmware-draft-3.249/rx-snapshot-build-and-native-C-3.249.json'
    layout_path = ROOT / 'firmware-draft-3.270/rx-layout-build-3.270.json'
    old = json.loads(old_path.read_text(encoding='utf-8'))
    layout = json.loads(layout_path.read_text(encoding='utf-8'))
    if digest(ZIG) != old['compiler_sha256'] or digest(ZIG) != layout['compiler_sha256']:
        raise ValueError('Compilerbindung abweichend')
    source_hashes = {'firmware-draft-3.247/' + n: h for n, h in old['source_sha256'].items()}
    source_hashes.update(layout['source_sha256'])
    for name, expected in source_hashes.items():
        if digest(ROOT / name) != expected:
            raise ValueError('Eingefrorene Quelle abweichend: ' + name)
    objects = dict(old['PPC_objects'])
    for name, expected in layout['objects'].items():
        if name in objects and objects[name] != expected:
            raise ValueError('Widerspruechliche Objektbindung')
        objects[name] = expected
    for name, expected in objects.items():
        if digest(ROOT / name) != expected:
            raise ValueError('Eingefrorenes Objekt abweichend')
    c_source = '''#include <stdint.h>
extern int nf_boot_uart_putc(uint32_t);
extern uint32_t nf_rx_snapshot_selftest(uint32_t *);
extern uint32_t nf_rx_layout_selftest(uint32_t *);
static int text(const char *s){while(*s){int r=nf_boot_uart_putc((uint8_t)*s++);if(r)return r;}return 0;}
static int hex(uint32_t v){const char *h="0123456789ABCDEF";for(unsigned i=0;i<8;i++){int r=nf_boot_uart_putc((uint8_t)h[v>>28]);if(r)return r;v<<=4;}return 0;}
int nf_notfunk_c_main(void){
 uint32_t snapshot_count=0,layout_count=0;
 uint32_t snapshot_result=nf_rx_snapshot_selftest(&snapshot_count);
 uint32_t layout_result=nf_rx_layout_selftest(&layout_count);
 uint32_t fields[8]={snapshot_result,snapshot_count,layout_result,layout_count,0x8006,44,0,0};
 int r=text("NFRXALL1:");if(r)return r;
 for(unsigned i=0;i<8;i++)if((r=hex(fields[i])))return r;
 if((r=text("\\r\\n")))return r;
 return snapshot_result||layout_result||snapshot_count!=14132||layout_count!=2085?-761:0;
}
'''
    meta = build('3.277', 'notfunk_rx_combined', c_source, '', spr_writes=(8, 9),
                 extra_objects=tuple(objects.items()), metadata={
                     'snapshot_expected_checks': 14132, 'layout_expected_checks': 2085,
                     'combined_expected_checks': 16217, 'frame_magic': 'NFRXALL1',
                     'synthetic_snapshots_only': True, 'numeric_bus_address_dereferences': False,
                     'RX_slot_or_cursor_writes': False, 'radio_command_generation': False,
                     'PCI_setup': False, 'ARM_start': False, 'DMA_enabled': False,
                     'RF_receiver_implemented': False,
                 })
    report = {'ok': True, 'created_utc': datetime.now(timezone.utc).isoformat(),
              'hardware_access': False, 'new_AP_image_installed': False, 'new_AP_execution': False,
              'build_script_sha256': digest(Path(__file__)),
              'shared_builder_sha256': digest(ROOT / 'build_boot_application_3_72.py'),
              'compiler_sha256': digest(ZIG), 'previous_source_sha256': source_hashes,
              'previous_object_sha256': objects, 'native_Windows_reports_reused': True,
              'previous_native_reports_sha256': {str(p.relative_to(ROOT)).replace('\\', '/'): digest(p)
                                                  for p in [old_path, layout_path]},
              'image_sha256': meta['image_sha256'], 'image_MD5': meta['image_MD5'],
              'image_bytes': meta['image_bytes'], 'memory_extent': meta['memory_extent'],
              'expected_snapshot_checks': 14132, 'expected_layout_checks': 2085,
              'expected_combined_checks': 16217,
              'limits': ['Neues lokales Image, noch keine neue AP-Ausfuehrung.',
                         'Beide Tests verwenden ausschliesslich eigene synthetische unveraenderliche Daten.',
                         'Bekannter Bootstart und Konsolen-UART; kein RF-/PCI-/ARM-/DMA-Start.']}
    with report_path.open('x', encoding='utf-8', newline='\n') as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print(json.dumps({'ok': True, 'image': meta['image_name'], 'image_bytes': meta['image_bytes'],
                      'image_MD5': meta['image_MD5'], 'combined_expected_checks': 16217,
                      'hardware': False}))


if __name__ == '__main__':
    main()
