"""Use the bundled pure-Python WebSocket implementation without pip."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent / '_vendor'))
