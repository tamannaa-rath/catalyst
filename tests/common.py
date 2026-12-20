"""Shared settings for the end-to-end tests. tests/run.py sets these; you rarely need to."""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.environ.get("CATALYST_URL", "http://localhost:3123")          # the app under test
DATA = os.environ.get("CATALYST_DATA", os.path.join(HERE, ".data"))     # the stand-in's data
STORE_PATH = os.path.join(DATA, "store.json")
FILES = os.path.join(DATA, "storage")
FIXTURES = os.path.join(HERE, "fixtures")                               # a chapter PDF, a broken one, a board photo
SHOTS = os.path.join(DATA, "screenshots")
os.makedirs(SHOTS, exist_ok=True)


def launch(p):
    """Chromium from Playwright, or your own Chrome if CHROME is set to its path."""
    chrome = os.environ.get("CHROME")
    return p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
