"""Removal must be explicit, narrow, repeatable and independent of personal audio."""
from pathlib import Path
import hashlib
import json
import tempfile
import unittest
from unittest.mock import patch

from tools.audio import register_custom_audio as packs
from tools.maintenance.cleanup_legacy_audio import clean, RETIRED


class AudioMigration(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()
        self.bank = self.root / 'public/audio'
        self.custom = self.bank / 'custom'
        self.custom.mkdir(parents=True)
        self.name = 'ag-reload-smg.wav'
        (self.bank / 'manifest.json').write_text(json.dumps([self.name]), encoding="utf-8")
        self.old = self.root / 'audio_inbox/LEIA-ME.txt'
        self.old.parent.mkdir()
        self.old.write_bytes(b'old stock file\r\n')

    def test_preview_windows_and_second_run(self):
        with patch.dict(RETIRED, {'audio_inbox/LEIA-ME.txt': hashlib.sha256(b'old stock file\n').hexdigest()}):
            self.assertEqual(len(clean(self.root)[0]), 1)
            self.assertTrue(self.old.exists())
            self.assertEqual(len(clean(self.root, apply=True)[0]), 1)
            self.assertFalse(self.old.parent.exists())
            self.assertEqual(clean(self.root, apply=True), ([], []))

    def test_preserve_user_changes_and_recordings(self):
        files = [self.old, self.old.parent / 'user.wav', self.custom / self.name, self.bank / self.name]
        for file in files:
            file.write_bytes(b'my own data')
        self.assertEqual(clean(self.root, apply=True), ([], ['audio_inbox/LEIA-ME.txt']))
        self.assertTrue(all(file.read_bytes() == b'my own data' for file in files))

    def test_custom_pack_keeps_original_intact(self):
        (self.bank / self.name).write_bytes(b'original')
        (self.custom / self.name).write_bytes((packs.BANK / self.name).read_bytes())
        with patch.object(packs, 'BANK', self.bank), patch.object(packs, 'CUSTOM', self.custom):
            packs.main()
        self.assertEqual(json.loads((self.custom / 'pack.json').read_text(encoding="utf-8"))['tracks'], [self.name])
        self.assertEqual((self.bank / self.name).read_bytes(), b'original')

    def test_custom_pack_rejects_unknown_clip(self):
        (self.custom / 'not-in-bank.wav').write_bytes(b'bad')
        with patch.object(packs, 'BANK', self.bank), patch.object(packs, 'CUSTOM', self.custom):
            with self.assertRaises(SystemExit):
                packs.main()
        self.assertFalse((self.custom / 'pack.json').exists())
