"""Writes the icons to src/icons: python tools/icons/build.py [name or part of a name ...]   (nothing: all)"""
import importlib
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / 'src' / 'icons'
sys.path.insert(0, str(HERE))
from kit import ALL  # noqa: E402


def load(only=None):
    """All drawings, or those of some modules. A module that is being worked on elsewhere does not have to load then."""
    for f in sorted((HERE / 'drawings').glob('*.py')):
        if not only or f.stem in only:
            importlib.import_module(f'drawings.{f.stem}')
    return ALL


def pick(words):
    """Names may be given in part. A module name before a colon loads only that module: melee: or melee:bat"""
    modules = {w.split(':')[0] for w in words if ':' in w}
    load(modules)
    parts = [w.split(':')[-1] for w in words]
    return [n for n in ALL if not parts or any(p in n for p in parts)]


def main():
    OUT.mkdir(exist_ok=True)
    for name in pick(sys.argv[1:]):
        svg = ALL[name]().svg()
        (OUT / f'{name}.svg').write_text(svg)
        print(f'{name:22} {len(svg):6} B')


if __name__ == '__main__':
    main()
