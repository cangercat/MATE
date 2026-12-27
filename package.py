"""Package only the portable HTML, CLI, documentation and verification data."""
import hashlib
import json
from pathlib import Path
import re
import zipfile

dist = Path('dist')
version = json.loads(Path('package.json').read_text(encoding='utf8'))['version']
html = dist / 'MATE.html'
assert ('MATE ' + version) in html.read_text(encoding='utf8')
docs = ['LICENSE', 'README.md', 'README.en.md', 'VERIFICATION.md', 'corpus.csv']
files = ['mate.mjs', 'src/core.mjs', 'MATE.html'] + docs
bundle = dist / 'MATE.zip'
stamp = (2026, 12, 27, 0, 0, 0)
with zipfile.ZipFile(bundle, 'w') as archive:
    for name in files:
        src = html if name == html.name else Path(name)
        info = zipfile.ZipInfo('MATE/' + name, stamp)
        info.create_system = 3
        info.external_attr = (0o100755 if name == 'mate.mjs' else 0o100644) << 16
        archive.writestr(info, src.read_bytes(), compress_type=zipfile.ZIP_DEFLATED)
with zipfile.ZipFile(bundle) as archive:
    assert archive.testzip() is None
    assert set(archive.namelist()) == {'MATE/' + name for name in files}
    assert archive.read('MATE/MATE.html') == html.read_bytes()
    for name in ('README.md', 'README.en.md', 'VERIFICATION.md'):
        text = archive.read('MATE/' + name).decode('utf8')
        for link in re.findall(r'\]\(([^)]+)\)', text):
            if not link.startswith(('https://', '#')):
                assert 'MATE/' + link.split('#')[0] in archive.namelist(), link
        if name.startswith('README'):
            for asset in ('MATE.html', 'MATE.zip', 'SHA256SUMS.txt'):
                assert 'https://github.com/cangercat/MATE/releases/latest/download/' + asset in text
checks = ''.join(f'{hashlib.sha256(path.read_bytes()).hexdigest()}  {path.name}\n' for path in (html, bundle))
(dist / 'SHA256SUMS.txt').write_bytes(checks.encode('ascii'))
print(checks, end='')
