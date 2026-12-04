"""Reiner Dialogwächter zum Abbrechen eines IOS-Reloads, ohne Gerätezugriff.

Der Aufrufer muss einen frischen, befehlsbezogenen Antwortstrom liefern.
Der Wächter sendet selbst nichts, startet keinen Reload und bestätigt keinen.
Nach einer Speicherfrage wird erst deren Folgefrage getrennt beantwortet.
Ein Timeout oder unbekannter Zustand berechtigt niemals zu einem Return.
Nicht nativ am AP geprüft; der stillgelegte Installer 3.280 bleibt gesperrt.
"""
import re


class ReloadCancelGuard:
    SAVE = re.compile(
        rb'(?:^|[\r\n])[ \t]*System configuration has been modified\. '
        rb'Save\? \[yes/no\]:[ \t]*(?=[\r\n]|\Z)')
    CONFIRM = re.compile(
        rb'(?:^|[\r\n])[ \t]*Proceed with reload\? \[confirm\]'
        rb'[ \t]*(?=[\r\n]|\Z)')
    RELOAD = re.compile(
        rb'%SYS-5-RELOAD:|IOS Bootloader - Starting system\.|'
        rb'Writing out the event log to flash:')

    def __init__(self, hostname, max_bytes=32768):
        if not re.fullmatch(r'[A-Za-z0-9_.:-]{1,128}', hostname):
            raise ValueError('Exact IOS hostname required')
        if not 128 <= max_bytes <= 32768:
            raise ValueError('Invalid observation bound')
        self.prompt = re.compile(
            rb'(?:^|[\r\n])' + re.escape(hostname.encode('ascii')) +
            rb'[>#](?:[ \t]+\((?:[0-9]{1,3}\.){3}[0-9]{1,3}\))?'
            rb'[ \t\r\n]*\Z')
        self.max_bytes = max_bytes
        self.total_bytes = 0
        self.buffer = b''
        self.state = 'await_question'
        self.save_question_seen = False
        self.actions = []

    def _block(self, reason):
        self.state = 'blocked:' + reason
        return []

    def feed(self, data):
        """Liefert höchstens eine neue Antwort; nie eine Bestätigung des Reloads."""
        if not isinstance(data, bytes):
            raise TypeError('Wire bytes required')
        if self.state.startswith('blocked:'):
            return []
        self.total_bytes += len(data)
        if self.total_bytes > self.max_bytes:
            return self._block('size')
        self.buffer += data
        if self.RELOAD.search(self.buffer):
            return self._block('reload_observed')
        if self.state == 'cancelled':
            return []
        events = [(m.start(), 'save', m) for m in self.SAVE.finditer(self.buffer)]
        events += [(m.start(), 'confirm', m) for m in self.CONFIRM.finditer(self.buffer)]
        if not events:
            return []
        # Mehrere unbeantwortete Fragen sind keine belegte frische Einzelfrage.
        if len(events) != 1:
            return self._block('ambiguous_questions')
        _, kind, match = events[0]
        if kind == 'save' and self.state == 'await_question':
            self.save_question_seen = True
            self.state = 'await_confirm'
            action = b'n\r'
        elif kind == 'confirm' and self.state in ('await_question', 'await_confirm'):
            self.state = 'await_exec'
            # IOS-[confirm] ist ein Einzelzeichenprompt: KEIN Return anhängen.
            action = b'n'
        else:
            return self._block('question_out_of_order')
        self.buffer = self.buffer[match.end():]
        self.actions.append(action)
        return [action]

    def settle(self):
        """Erst nach einer ruhigen Leitung den exakten EXEC-Prompt abschließen.

        Der Aufrufer muss diese Ruhe separat messen. Ein Zwischenfragment wie
        AP# aus dem Echo AP#reload darf nicht voreilig als Ende gelten.
        """
        if self.state in ('await_question', 'await_exec') and self.prompt.search(self.buffer):
            self.state = 'cancelled'
        return self.state

    def timeout(self):
        if self.state != 'cancelled' and not self.state.startswith('blocked:'):
            self._block('timeout')
        return self.state
