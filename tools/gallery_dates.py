"""Record the first addition of each FXD source, independent of preview rebuilds."""
from datetime import datetime
from pathlib import Path
import json
import os
import re
import subprocess


def source_dates(repo):
    src = Path('BryanChi_FX_Devices/src')
    scripts, editor = src/'FX Layout Plugin Scripts', src/'FX Layouts'
    history = subprocess.check_output([
        'git', '-C', repo, '-c', 'core.quotePath=false', 'log', 'main', 'HEAD',
        '--format=@%aI', '--name-only', '--diff-filter=A', '--no-renames',
        '--', scripts, editor
    ], text=True)
    dates = {}
    for line in history.splitlines():
        if line.startswith('@'):
            stamp = line[1:]
        elif line.endswith(('.ini', '.lua')):
            file = Path(line)
            is_editor = file.suffix == '.ini'
            name = re.sub(r' \([^()]*\)$', '', file.stem) if is_editor else file.stem
            key = (is_editor, name)
            if key not in dates or datetime.fromisoformat(stamp) < datetime.fromisoformat(dates[key]):
                dates[key] = stamp

    # Local-only panels such as FXD Bounce have no commit yet.
    for directory, ext in [(scripts, '*.lua'), (editor, '*.ini')]:
        for file in (repo/directory).rglob(ext):
            name = re.sub(r' \([^()]*\)$', '', file.stem) if directory == editor else file.stem
            key = (directory == editor, name)
            if key not in dates:
                birth = getattr(file.stat(), 'st_birthtime', None)
                if birth:
                    dates[key] = datetime.fromtimestamp(birth).astimezone().isoformat(timespec='seconds')
    return dates


def add_dates(catalog, index, repo):
    previous = {row['id']: row.get('madeAt') for row in json.loads(index.read_text())} if index.exists() else {}
    dates = None
    for row in catalog:
        stamp = previous.get(row['id'])
        if not stamp:
            if dates is None:
                dates = source_dates(repo)
            stamp = dates.get((row['kind'] == 'Editor', row['name']))
        if not stamp:
            raise ValueError('No layout creation date for ' + row['name'])
        row['madeAt'] = stamp


if __name__ == '__main__':
    index = Path('fx-devices/gallery/index.json')
    catalog = json.loads(index.read_text())
    add_dates(catalog, index, Path(os.environ['FXD_ROOT']))
    index.write_text(json.dumps(catalog, ensure_ascii=False, separators=(',', ':'))+'\n')
