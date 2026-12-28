"""Regression: Windows CP1252 default must not affect game JSON or tooling."""
import subprocess, sys, unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
class Utf8Install(unittest.TestCase):
    def test_server_import_under_cp1252(self):
        code="""import io; io.text_encoding=lambda encoding,*a: encoding if encoding is not None else 'cp1252'
from server import app,match
assert len(match.CONFIG['weapons']) == 11
assert app.PROTOCOL == 1
"""
        subprocess.run([sys.executable,'-X','utf8=0','-B','-c',code],cwd=ROOT,check=True,timeout=15)
    def test_json_io_explicit(self):
        import ast
        for folder in ('server','tools','tests'):
            for path in (ROOT/folder).rglob('*.py'):
                if '_vendor' in path.parts:continue
                for node in ast.walk(ast.parse(path.read_text(encoding='utf-8'))):
                    if isinstance(node,ast.Call) and isinstance(node.func,ast.Attribute) and node.func.attr in ('read_text','write_text'):
                        self.assertTrue(any(k.arg=='encoding' for k in node.keywords) or len(node.args)>=(1 if node.func.attr=='read_text' else 2),f'{path}:{node.lineno}')
