"""Kombinierte eigene native C-Prüfung und vollständige Original-Recovery sichern."""
from pathlib import Path
from datetime import datetime, timezone
from hashlib import sha256
import json

from freeze_hardware_checkpoint_3_47 import freeze

ROOT = Path(__file__).resolve().parent


def read(name):
    return json.loads((ROOT / name).read_text(encoding='utf-8'))


def put(path, text):
    with path.open('x', encoding='utf-8', newline='\n') as f:
        f.write(text)


def main():
    build = read('firmware-draft-3.277/boot-build-3.277.json')
    model = read('firmware-draft-3.278/rx-combined-image-model-3.278.json')
    cancel = read('ios-native-reload-cancel-3.293.json')
    native = read('ios-own-boot-test-3.298.json')
    recovery = read('ios-original-recovery-3.299b.json')
    backup = read('ios-private-config-backup-3.294.json')
    directory = read('ios-boot-config-directory-3.296.json')
    tests = read('firmware-draft-3.291/reload-cancel-guard-3.291.json')
    if not all(v['ok'] for v in (model, cancel, native, recovery, backup, directory, tests)):
        raise ValueError('Native Prüfung oder Recovery unvollständig')
    fields = [0, 14132, 0, 2085, 0x8006, 44, 0, 0]
    if native.get('selftest_fields') != fields or not native.get('own_code_executed_proven') or not native.get('returned_to_boot_monitor'):
        raise ValueError('Kombinierter C-Befund abweichend')
    if native.get('XMODEM_blocks_acknowledged') != 52 or native.get('own_file_size_verified') != 6656:
        raise ValueError('Übertragungsbeleg abweichend')
    if cancel.get('cancel_actions_hex') != ['6e0d', '6e'] or not cancel.get('native_cancel_prompt_verified'):
        raise ValueError('Getrennter negativer Dialog nicht belegt')
    if recovery.get('previous_image_MD5_verified') != 'eaad5b934119c791e1b1729b8f578999' or recovery.get('combined_image_MD5_verified') != build['image_MD5']:
        raise ValueError('Imageidentitäten nach Neustart abweichend')
    if (not recovery.get('original_default_boot_path_verified') or not recovery.get('privilege_restored') or
        not recovery.get('port_closed') or recovery.get('configured_boot_config_file_bytes_verified') != 0 or
        recovery.get('radio_interface_inventory') != [{'index': i, 'status': 'up, line protocol is up'} for i in (0, 1)]):
        raise ValueError('Originalzustand nicht vollständig')
    for e in tests['sources']:
        if sha256((ROOT / e['file']).read_bytes()).hexdigest() != e['sha256']:
            raise ValueError('Geprüfter Wächter geändert')
    if sha256((ROOT / ('firmware-draft-3.277/' + build['image_name'])).read_bytes()).hexdigest() != build['image_sha256']:
        raise ValueError('Natives Image geändert')
    d = ROOT / 'firmware-draft-3.300'
    d.mkdir(exist_ok=False)
    evidence_files = ('ios-native-reload-cancel-3.293.json', 'ios-private-config-backup-3.294.json',
                      'ios-private-boot-config-3.295.json', 'ios-boot-config-directory-3.296.json',
                      'ios-original-recovery-3.297.json', 'ios-own-boot-test-3.298.json',
                      'ios-original-recovery-3.299.json', 'ios-original-recovery-3.299b.json',
                      'install_rx_combined_3_298.py', 'check_native_reload_cancel_3_293.py',
                      'read_original_recovery_3_299b.py')
    audit = {
        'ok': True, 'created_utc': datetime.now(timezone.utc).isoformat(),
        'native_test_utc': native['created_utc'], 'full_original_readback_utc': recovery['created_utc'],
        'hardware_access': True, 'new_own_diagnostic_image_installed': True,
        'own_PPC_C_execution_proven': True, 'image_name': build['image_name'],
        'image_bytes': 6656, 'image_MD5': build['image_MD5'], 'image_sha256': build['image_sha256'],
        'XMODEM_blocks_acknowledged': 52, 'native_selftest_fields': fields,
        'native_snapshot_C_checks': 14132, 'native_layout_C_checks': 2085,
        'native_combined_C_checks': 16217, 'diagnostic_inputs_are_synthetic': True,
        'returned_to_boot_monitor': True, 'original_default_reset_completed': True,
        'full_original_readback_queries': 6, 'original_default_boot_path_verified': True,
        'boot_monitor_break_enabled': True, 'manual_boot_enabled': False,
        'old_image_MD5': recovery['previous_image_MD5_verified'],
        'new_image_MD5_after_stock_boot': recovery['combined_image_MD5_verified'],
        'radio_interface_inventory': recovery['radio_interface_inventory'],
        'User_EXEC_restored': True, 'own_serial_port_closed': True,
        'native_negative_cancel_test_passed': True, 'negative_cancel_actions_hex': ['6e0d', '6e'],
        'old_installer_3_280_reactivated': False,
        'private_running_configuration_backup_completed': True,
        'regular_startup_config_absence_message_observed': True,
        'configured_boot_config_file_bytes_before': 0, 'configured_boot_config_file_bytes_after': 0,
        'private_config_difference_count_is_valid_semantic_change_count': False,
        'explicit_configuration_save_command_sent': False,
        'authorized_positive_reload_confirmation_hex': '0d',
        'preservation_of_pre_3_280_unsaved_changes_proven': False,
        'original_BOOT_changed_by_test': False, 'original_firmware_overwritten': False,
        'known_console_UART_used': True, 'radio_or_other_unknown_peripheral_writes_requested': False,
        'PCI_enumeration_requested': False, 'ARM_firmware_started': False, 'DMA_started': False,
        'RF_transmit_command': False, 'real_RF_reception_proven': False,
        'functional_OpenTraffic_receiver': False, 'independent_review_completed': False,
        'nine_full_image_model_cases_preserved': True,
        'nonvolatile_register_preservation_checked_in_model': 18,
        'native_nonvolatile_register_trace_measured': False,
        'private_access_helpers_or_raw_logs_exported': False,
        'private_evidence_sha256': {n: sha256((ROOT / n).read_bytes()).hexdigest() for n in evidence_files},
        'private_native_log_sha256': native['local_transcript_sha256'],
        'private_full_readback_log_sha256': recovery['private_log_sha256'],
        'limits': [
            'C-CHECKs prüfen synthetische exklusive Kopien, keine echten Funkframes.',
            'Keine Live-Puffer-, IRQ-, Cache- oder DMA-Kohärenz bewiesen.',
            'Der erste Nachprüfversuch299 war vor CAPWAP-Bereitschaft; vollständiger neuer Nachweis299b ist getrennt erhalten.',
            'Startup-Abwesenheit in294 erlaubt keine Interpretation der dortigen400Vergleichszeilen als reale Konfigurationsänderungen.',
            'Neue Firmware ist ein Diagnoseimage, kein 5,9-GHz-/10-MHz-Empfänger.']}
    put(d / 'combined-native-C-and-recovery-3.300.json', json.dumps(audit, ensure_ascii=False, indent=2) + '\n')
    status = {
        'ok': True, 'milestone': '3.300', 'hardware_access': True,
        'new_own_native_C_execution': True, 'native_C_checks': 16217,
        'own_diagnostic_image_installed': build['image_name'],
        'original_operation_fully_reconfirmed': True, 'last_native_test': '3.298',
        'full_original_readback': '3.299b', 'independent_review_completed': False,
        'functional_Notfunk_radio_receiver': False, 'real_RF_reception_proven': False,
        'next_work': ['Begründeten Live-Pufferbesitz und passive Kopiergrenzen weiter klären.',
                      'Cache-/DMA-Kohärenz, hohe Speicherbereitschaft und echte RF-Daten bleiben offen.',
                      'Keine unbekannten MMIO-Stores oder Radio-Startbefehle aus den synthetischen Tests ableiten.']}
    put(d / 'Einsatzstatus-3.300.json', json.dumps(status, ensure_ascii=False, indent=2) + '\n')
    details = '''# Kombinierter eigener C-Selbsttest nativ bestanden – Stand 3.300

Das eigene Image `notfunk-rx-combined-3.277.mzip` wurde in Versuch 3.298 auf dem Cisco-AP ausgeführt. Beide C-Selbsttests bestehen gemeinsam mit **16.217 CHECKs**. Danach wurde der Originalbetrieb durch sechs vollständige Leseabfragen 3.299b frisch bestätigt.

| Befund | Nachgewiesenes Ergebnis |
| --- | --- |
| Eigenes Image | 6.656 Byte, MD5 `078a4e6da80ba9fcdab7ff07891724b1` |
| Übertragung | 52 bestätigte XMODEM-Blöcke und Dateigröße geprüft |
| Native Snapshot-Prüfung | Ergebnis 0, 14.132 CHECKs |
| Native Ringlayout-Prüfung | Ergebnis 0, 2.085 CHECKs |
| Diagnoserahmen | `[0,14132,0,2085,32774,44,0,0]` |
| Rückkehr | eigener Code kehrt zum Bootmonitor zurück |
| Original-Recovery | Original-BOOT, Enable Break yes, Manual Boot no |
| Beide Imageidentitäten | altes und neues eigenes Image MD5-gleich geprüft |
| Funkinterfaces | Dot11Radio0 und Dot11Radio1 up, line protocol up |
| Abschluss | User EXEC und geschlossener serieller Port |

Der [kuratierte native Beleg](../evidence/combined-native-C-and-recovery-3.300.json) bindet die lokalen Originalbelege über SHA-256. Private Zugangshilfen, Konsolenrohdaten und Konfigurationsinhalte bleiben lokal.

## Korrigierter Bootablauf

Der separate Abbruchwächter aus 3.290 wurde nach seinen 1.817 Offline-Fällen und 12.506 Assertions in 3.293 am tatsächlichen IOS-Dialog angebunden. Speicherfrage und Neustartfrage wurden getrennt mit `n` plus CR und anschließend ausschließlich `n` beantwortet. Ein frischer EXEC-Prompt sowie Originalzustand vor und nach dem Dialog bestätigten den Abbruch ohne Neustart. Der alte fehlerhafte Installer 3.280 bleibt unverändert stillgelegt.

Vor dem späteren autorisierten Diagnoseboot wurde die laufende Konfiguration privat gesichert. Die reguläre `startup-config` war nicht vorhanden; die im Original-BOOT genannte Datei `flash:/config.txt` wurde lesend als 0 Byte bestätigt. Der naive Vergleich mit der Abwesenheitsmeldung in 3.294 ist kein gültiger Konfigurationsänderungsnachweis. Beim temporären Boot wurde die Speicherfrage mit `n` plus CR beantwortet und erst die getrennte Neustartfrage bewusst bestätigt. Es wurde kein Konfigurationsspeicherbefehl gesendet. Die Boot-Konfigurationsdatei ist auch nach dem Originalstart 0 Byte; der Original-BOOT wurde nicht verändert. Der Effekt des historischen Versuchs 3.280 auf damals ungespeicherte Änderungen bleibt unbekannt.

Das neue private Installationsprogramm prüfte vor Gerätezugriff 21 Quell-/Objektbindungen, Imageformat, neun Modellfälle, den nativen negativen Abbruchbeleg und die privaten Sicherungsbelege. Sieben zusätzliche Parser-Fixtures prüfen frische Kommandoechos, beide Frageformen und Ablehnungen unbekannter Antworten. Private Programme werden nicht exportiert.

Der erste nachfolgende Leseversuch 3.299 erhielt ausdrücklich die Meldung, dass CAPWAP noch nicht gestartet sei. Er bleibt als fehlgeschlagener Vorlauf erhalten. Die spätere separate Sitzung 3.299b schloss alle sechs Abfragen ab; sie ist der vollständige Recovery-Nachweis.

## Reichweite und Nachbau

Die nativen C-CHECKs verwenden synthetische exklusive Kopien und prüfen Parser sowie numerische Ringbeschreibung. Das sind keine empfangenen Funkframes. Eigener Code nutzt den bekannten Konsolen-UART; PCI-, ARM-Firmware-, DMA- und RF-Start wurden nicht angefordert. Die Erhaltung der 18 nichtflüchtigen Register ist im Modell geprüft; ein nativer Registertrace wurde nicht gemessen.

Das vollständige Archiv 3.300 enthält die unveränderte Basis 3.272, die eigenen Zwischenmodelle, den Image-Build, den getrennten Dialogwächter und kuratierte native Ergebnisse. Die 59 früheren Gesamtcheckpoints bleiben erhalten; 3.300 ist der 60. Gesamtcheckpoint. Compiler und Hardwarezugang sind separat erforderlich. Rebuild-Ausgaben in einer frischen Arbeitskopie erzeugen; die eingefrorenen Belege und fertigen Buildausgaben nicht überschreiben. Build- und Modellaufrufe sowie ihre Abhängigkeiten sind im unveränderten Arbeitsbefund 3.283 dokumentiert.

Ein neuer unabhängiger Review ist nicht abgeschlossen. Live-Pufferbesitz, Cache-/DMA-Kohärenz, hohe Speicherbereitschaft, Registersemantik, echte RF-Daten, 5,9 GHz / 10 MHz und physischer Sampletakt bleiben offen. **Dies ist ein auf dem AP getestetes Diagnoseimage, noch kein funktionsfähiger OpenTraffic-Empfänger.**
'''
    put(ROOT / 'Nativer-Kombinationstest-3.300.md', details)
    put(ROOT / 'Projektstand-3.300.txt', details)
    put(ROOT / 'Fortsetzung-3.300.txt', 'Stand3.300: eigener kombinierter C-Test3.298 mit16217CHECKs nativ bestanden;vollständige Original-Recovery3.299b.\n'
        'Alte Belege/Installer3.280 unverändert erhalten. Kein RF-Empfänger. Private Zugriffshilfen/Rohlogs/Konfigurationen niemals veröffentlichen.\n'
        'Nächste Arbeit:begründeten Live-Pufferbesitz,Cache/DMA und hohe Speicherbereitschaft weiter klären.\n'
        'GitHub-Fortsetzung-3.300.txt und separater API-Beleg halten den später bestätigten Upload fest.\n')
    # Explizite eigene Quellen/Artefakte; keine privaten Serienzugänge aufnehmen.
    scripts = ['finalize_integration_3_300.py', 'build_rx_combined_3_277.py',
               'reload_cancel_guard_3_290.py', 'check_reload_cancel_guard_3_291.py',
               'RX-Diagnoseimage-Arbeitsstand-3.283.md', 'Original-Recovery-Arbeitsstand-3.292.md',
               'Nativer-Kombinationstest-3.300.md']
    allowed = {'.mjs', '.json', '.c', '.S', '.ld', '.o', '.elf', '.mzip', '.ppc-fixture'}
    for version in ('3.273', '3.274', '3.275', '3.276', '3.277', '3.278', '3.283', '3.291', '3.292'):
        for path in sorted((ROOT / ('firmware-draft-' + version)).iterdir()):
            if not path.is_file() or path.is_symlink() or path.suffix not in allowed:
                raise ValueError('Unerwartetes eigenes Artefakt: ' + str(path))
            scripts.append(path.relative_to(ROOT).as_posix())
    freeze('3.300', '3.272', '034d570b334429e63c4330b12150ae19678ffee1384a75dd96c9d03691638326',
           'OpenTraffic-RX-Ringbeschreibung-3.272.zip', 'RX-Ringbeschreibung-Paket-3.272.json',
           ('3.300',), tuple(scripts), 'OpenTraffic-Nativer-Kombinationstest-3.300.zip',
           'Nativer-Kombinationstest-Paket-3.300.json', hardware_access=True,
           own_native_execution=True, diagnostic_files_installed=True, C_decoder_native_tested=True)


if __name__ == '__main__':
    main()
