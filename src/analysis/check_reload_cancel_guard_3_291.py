"""Hardwarefreie Regressionen für den getrennten Reload-Abbruchdialog."""
from datetime import datetime, timezone
from hashlib import sha256
from pathlib import Path
import json

from reload_cancel_guard_3_290 import ReloadCancelGuard

ROOT = Path(__file__).resolve().parent
SAVE = b'System configuration has been modified. Save? [yes/no]: '
CONFIRM = b'Proceed with reload? [confirm]'
checks = 0
cases = 0


def check(value, message):
    global checks
    checks += 1
    if not value:
        raise AssertionError(message)


def feed_chunks(guard, wire, cut):
    actions = []
    for part in (wire[:cut], wire[cut:]):
        actions += guard.feed(part)
    return actions


def main():
    global cases
    output = ROOT / 'firmware-draft-3.291/reload-cancel-guard-3.291.json'
    if output.exists():
        raise FileExistsError('Previous test evidence preserved')
    # Alle Zweiteilungen beider Fragen; Antworten werden nicht zusammengefasst.
    for a in range(len(SAVE) + 1):
        for b in range(len(CONFIRM) + 1):
            g = ReloadCancelGuard('AP')
            check(feed_chunks(g, SAVE, a) == [b'n\r'], 'Save response')
            check(g.state == 'await_confirm', 'Wait for actual next question')
            check(feed_chunks(g, CONFIRM, b) == [b'n'], 'Cancel confirmation without CR')
            check(g.state == 'await_exec', 'No premature cancellation success')
            check(g.feed(b'\r\nAP#') == [], 'No write on EXEC')
            check(g.settle() == 'cancelled', 'Exact final prompt required')
            check(g.actions == [b'n\r', b'n'], 'No save or reload confirmation')
            cases += 1
    # Direkte Bestätigungsfrage ohne Speicherfrage, byteweise und zweigeteilt.
    for cut in range(len(CONFIRM) + 1):
        g = ReloadCancelGuard('AP')
        check(feed_chunks(g, CONFIRM, cut) == [b'n'], 'Direct confirm cancellation')
        check(not g.save_question_seen, 'No invented save question')
        g.feed(b'\r\nAP>')
        check(g.settle() == 'cancelled', 'User EXEC also closes dialog')
        cases += 1
    g = ReloadCancelGuard('AP')
    actions = []
    for byte in SAVE:
        actions += g.feed(bytes([byte]))
    for byte in CONFIRM:
        actions += g.feed(bytes([byte]))
    check(actions == [b'n\r', b'n'], 'One-byte serial fragmentation')
    cases += 1
    # Alter Prompt innerhalb eines Kommandoechos darf keinen Erfolg ergeben.
    g = ReloadCancelGuard('AP')
    check(g.feed(b'AP#') == [] and g.state != 'cancelled', 'Partial prompt waits for settle')
    g.feed(b'reload\r\n')
    check(g.settle() == 'await_question', 'Command echo is not final prompt')
    check(g.timeout() == 'blocked:timeout' and not g.actions, 'No timeout write')
    cases += 1
    for wire in (b'Unknown question [yes/no]: ', b'OTHER#', b'ap:', b'AP(config)#',
                 b'Save? [yes/no]: ', b'Proceed with erase? [confirm]'):
        g = ReloadCancelGuard('AP')
        check(g.feed(wire) == [], 'Unknown input produces no response')
        check(g.settle() != 'cancelled', 'Unknown input is not confirmed EXEC')
        check(g.timeout() == 'blocked:timeout' and not g.actions, 'Fail closed')
        cases += 1
    g = ReloadCancelGuard('AP')
    check(g.feed(SAVE + b'\r\n' + CONFIRM) == [], 'Do not reuse old combined questions')
    check(g.state == 'blocked:ambiguous_questions', 'Ambiguous input blocked')
    cases += 1
    for duplicate in (SAVE, CONFIRM):
        g = ReloadCancelGuard('AP')
        g.feed(SAVE)
        if duplicate == CONFIRM:
            g.feed(CONFIRM)
        check(g.feed(duplicate) == [], 'Duplicate question cannot produce extra write')
        check(g.state.startswith('blocked:'), 'Question order blocked')
        cases += 1
    for wire in (b'%SYS-5-RELOAD: Reload requested by console.',
                 b'IOS Bootloader - Starting system.',
                 b'Writing out the event log to flash:/event.log'):
        for before in (False, True):
            g = ReloadCancelGuard('AP')
            if before:
                g.feed(CONFIRM)
                g.feed(b'\r\nAP#')
                g.settle()
            check(g.feed(wire) == [], 'No writes after observed reboot')
            check(g.state == 'blocked:reload_observed', 'Actual reboot overrides success')
            cases += 1
    g = ReloadCancelGuard('AP', max_bytes=128)
    check(g.feed(b'x' * 129) == [] and g.state == 'blocked:size', 'Size bound')
    check(g.feed(CONFIRM) == [] and not g.actions, 'Blocked guard stays silent')
    cases += 1
    g = ReloadCancelGuard('AP')
    g.feed(CONFIRM)
    g.feed(b'\r\nAP# (192.0.2.1)')
    check(g.settle() == 'cancelled', 'Documented optional prompt annotation')
    check(all(a in (b'n\r', b'n') for a in g.actions), 'Only negative answers')
    cases += 1
    report = {
        'ok': True, 'created_utc': datetime.now(timezone.utc).isoformat(),
        'cases': cases, 'assertions': checks, 'hardware_access': False,
        'serial_module_imported': False, 'native_cancel_test_completed': False,
        'full_IOS_emulation': False, 'new_image_AP_execution': False,
        'save_and_confirm_questions_handled_separately': True,
        'confirmation_cancel_has_no_CR': True, 'timeout_sends_nothing': True,
        'old_030d_sequence_removed': True,
        'sources': [{'file': f, 'sha256': sha256((ROOT / f).read_bytes()).hexdigest()}
                    for f in ('reload_cancel_guard_3_290.py', 'check_reload_cancel_guard_3_291.py')],
        'references': [
            {'url': 'https://www.cisco.com/c/en/us/td/docs/ios/fundamentals/command/reference/cf_book/cf_r1.html',
             'scope': 'reload command example ends with n at Proceed with reload confirmation; not a native AP validation'},
            {'url': 'https://www.cisco.com/E-Learning/bulk/public/tac/cim/cib/using_cisco_ios_software/lab6/lab_steps.htm',
             'scope': 'save and reload confirmation are distinct questions'}],
        'limitations': ['Requires a fresh command-correlated response stream and separately measured quiet time.',
                        'No private installer has been changed or reactivated.',
                        'Does not prove target IOS cancellation behavior or preserve unknown pre-reload runtime changes.']}
    output.parent.mkdir(exist_ok=True)
    with output.open('x', encoding='utf-8', newline='\n') as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print(json.dumps({'ok': True, 'cases': cases, 'assertions': checks, 'hardware_access': False}))


if __name__ == '__main__':
    main()
