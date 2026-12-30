#!/usr/bin/env python3
"""Make a release of Qobuz Browser: LMS offers it as an update once it is pushed.

  python3 tools/release.py              the next version (0.1.24.13 -> 0.1.24.14)
  python3 tools/release.py 0.1.25.1     that version
  python3 tools/release.py --check      change nothing: are the tests, the versions, the zip and its checksum right?

Before: write what changed in CHANGELOG.md, under a heading "## Next" at its top.
It runs the tests, puts the version in install.xml, repo.xml and CHANGELOG.md, builds QobuzBrowser.zip and puts its
checksum in repo.xml. When a test fails, nothing is changed. It does not commit or push.
Needs: Python 3, Perl, Node 18 or later, zip (a Mac with Xcode's command line tools has all but Node).
"""
import datetime
import hashlib
import pathlib
import re
import shutil
import subprocess
import sys
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
PLUGIN, ZIP = ROOT / 'QobuzBrowser', ROOT / 'QobuzBrowser.zip'
INSTALL, REPO, LOG = PLUGIN / 'install.xml', ROOT / 'repo.xml', ROOT / 'CHANGELOG.md'
IN_INSTALL = re.compile(r'(<version>)([\d.]+)(</version>)')
IN_REPO = re.compile(r'(<plugin name="QobuzBrowser" version=")([\d.]+)(")')
IN_SHA = re.compile(r'(<sha>)([0-9a-f]*)(</sha>)')


def stop(why):
    sys.exit('STOPPED: ' + why)


def find(path, pattern):
    found = pattern.findall(path.read_text('utf-8'))
    if len(found) != 1:
        stop(f'{path.name}: expected one {pattern.pattern}, found {len(found)}')
    return found[0][1]


def put(path, pattern, value):
    path.write_text(pattern.sub(lambda m: m[1] + value + m[3], path.read_text('utf-8')), 'utf-8')


def number(version):
    return [int(n) for n in version.split('.')]


def tests():
    page = PLUGIN / 'HTML/EN/plugins/QobuzBrowser/html/page/page.js'
    for name, cmd in (('page.js reads', ['node', '--check', str(page)]),
                      ('page tests', ['node', '--test', str(ROOT / 'tests/page.test.js')]),
                      ('plugin tests', ['perl', str(ROOT / 'tests/plugin.t')])):
        if not shutil.which(cmd[0]):
            stop(f'{cmd[0]} is not installed; the {name} need it')
        run = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
        if run.returncode:
            print(run.stdout + run.stderr)
            stop(f'{name} failed; nothing was changed')
        print('ok  ' + name)


def sources():
    return {str(p.relative_to(ROOT)): p.read_bytes() for p in PLUGIN.rglob('*') if p.is_file() and p.name != '.DS_Store'}


def check():
    """What is wrong with the release as it stands."""
    wrong = []
    a, b = find(INSTALL, IN_INSTALL), find(REPO, IN_REPO)
    if a != b:
        wrong.append(f'install.xml says {a}, repo.xml {b}')
    if hashlib.sha1(ZIP.read_bytes()).hexdigest() != find(REPO, IN_SHA):
        wrong.append('the checksum in repo.xml is not that of QobuzBrowser.zip')
    with zipfile.ZipFile(ZIP) as z:
        packed = {n: z.read(n) for n in z.namelist() if not n.endswith('/')}
    if packed != sources():
        wrong.append('QobuzBrowser.zip does not hold the files of QobuzBrowser/ as they are now')
    if f'## {a} ' not in LOG.read_text('utf-8'):
        wrong.append(f'CHANGELOG.md has no {a}')
    return wrong


def main():
    args = sys.argv[1:]
    if args in (['-h'], ['--help']):
        print(__doc__)
        return
    if args == ['--check']:
        tests()
        wrong = check()
        if wrong:
            stop('; '.join(wrong))
        print('ok  release ' + find(INSTALL, IN_INSTALL))
        return
    if len(args) > 1 or (args and not re.fullmatch(r'\d+(\.\d+)+', args[0])):
        stop('one version number, such as 0.1.24.14 (or --check)')

    now = find(INSTALL, IN_INSTALL)
    version = args[0] if args else '.'.join(map(str, number(now)[:-1] + [number(now)[-1] + 1]))
    if number(version) <= number(now):
        stop(f'{version} is not newer than {now}: LMS would not offer it')
    for pattern, path in ((IN_REPO, REPO), (IN_SHA, REPO)):
        find(path, pattern)
    log = LOG.read_text('utf-8')
    if len(re.findall(r'^## Next[ \t]*$', log, re.M)) != 1:
        stop('CHANGELOG.md needs one heading "## Next" with what changed')
    if not re.search(r'^## Next[ \t]*\n+(?!## )\S', log, re.M):
        stop('CHANGELOG.md says nothing under "## Next"')
    tests()

    put(INSTALL, IN_INSTALL, version)
    put(REPO, IN_REPO, version)
    LOG.write_text(re.sub(r'^## Next[ \t]*$', f'## {version} — {datetime.date.today()}', log, flags=re.M), 'utf-8')
    ZIP.unlink(missing_ok=True)
    subprocess.run(['zip', '-rqX', ZIP.name, PLUGIN.name, '-x', '*.DS_Store'], cwd=ROOT, check=True)
    put(REPO, IN_SHA, hashlib.sha1(ZIP.read_bytes()).hexdigest())
    wrong = check()
    if wrong:
        stop('; '.join(wrong))
    print(f'ok  release {version}\n\nNow commit all changes and push them. LMS offers the update some five minutes later.')


if __name__ == '__main__':
    main()
