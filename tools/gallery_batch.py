"""Import approved FXD host previews without rebuilding unrelated gallery entries."""
import hashlib
import os
from gallery_dates import add_dates
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path


def accepted(folder):
    for row in json.loads((folder / 'progress.json').read_text()):
        if row.get('verified') is not True:
            continue
        slug = row['slug']
        if not re.fullmatch(r'[a-z0-9_-]+', slug):
            raise ValueError(slug)
        name, maker = row['name'], row['vendor']
        capture = folder / slug / 'live.png'
        if not name or not maker or not capture.is_file():
            raise ValueError(f'Missing verified preview or metadata for {slug}')
        yield name, maker, capture


def import_batch(folder):
    dest = Path('fx-devices/gallery')
    index = dest / 'index.json'
    catalog = json.loads(index.read_text())
    by_name = {item['name'].casefold(): item for item in catalog}
    seen = set()
    with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
        for name, maker, capture in accepted(folder):
            key = name.casefold()
            uid = hashlib.sha1(('Plugin' + name).encode()).hexdigest()[:12]
            image = f'/fx-devices/gallery/{uid}.webp'
            item = dict(name=name, maker=maker, kind='Plugin', id=uid, image=image)
            if key in by_name and 'madeAt' in by_name[key]:
                item['madeAt'] = by_name[key]['madeAt']
            if key in seen or (key in by_name and by_name[key] != item):
                raise ValueError(f'Review conflicting gallery entry for {name}')
            seen.add(key)
            if key not in by_name:
                catalog.append(item)
            subprocess.run(['cwebp', '-quiet', '-q', '88', '-resize', '0', '432',
                            str(capture), '-o', str(Path(tmp) / (uid + '.webp'))], check=True)
        if not seen or len({entry['id'] for entry in catalog}) != len(catalog):
            raise ValueError('Empty batch or duplicate gallery ID')
        repo = Path(os.environ.get('FXD_ROOT', folder.parent/'FX Devices GITHUB/BryanChi-FX-Devices'))
        add_dates(catalog, index, repo)
        for img in Path(tmp).glob('*.webp'):
            img.replace(dest / img.name)
        output = Path(tmp) / index.name
        output.write_text(json.dumps(catalog, ensure_ascii=False, separators=(',', ':')) + '\n')
        output.replace(index)
    print(f'{len(seen)} accepted previews, {len(catalog)} total layouts')


if __name__ == '__main__':
    import_batch(Path(sys.argv[1]))
