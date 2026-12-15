import io, tempfile, unittest, wave
from pathlib import Path
from tools.audio.import_audio import import_local, register, usable

def wav():
    b=io.BytesIO()
    with wave.open(b,'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(8000);w.writeframes(b'\x00\x00'*800)
    return b.getvalue()
class AudioImport(unittest.TestCase):
    def test_manual_import_and_preserve(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)/'audio';root.mkdir();inbox=Path(tmp)/'inbox';inbox.mkdir()
            (inbox/'snd_gunshot1 (1).wav').write_bytes(wav());(inbox/'dull_explosion.wav').write_bytes(b'not audio')
            (root/'step.wav').write_bytes(wav());(inbox/'snd_footsteps1.wav').write_bytes(wav()+b'new')
            self.assertEqual(import_local(root,[inbox]),1);self.assertEqual(register(root),['gunshot.wav','step.wav']);self.assertEqual((root/'step.wav').read_bytes(),wav());self.assertFalse(usable(root/'explosion.wav'))
    def test_invalid_wav_excluded(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp);(root/'gunshot.wav').write_bytes(b'bad');self.assertEqual(register(root),[])
