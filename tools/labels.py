#!/usr/bin/env python3
"""Label images and texts for Qobuz Browser, made from Wikipedia on your own Mac.

  python3 tools/labels.py "Warner Classics" "ECM Records"
  python3 tools/labels.py "Decca Music Group Ltd.=https://en.wikipedia.org/wiki/Decca_Records"
                                                      Qobuz's name = the address of the right article (or its title)
  python3 tools/labels.py --list http://192.168.1.10:9000            the labels of your Qobuz favourites, as Qobuz writes them

  --to FOLDER   where the files go (else: Qobuz labels, in Documents)
  --short       only the introduction, not the article's history as well
  --force       make files again that are there already (else they are left alone, with your changes)

For each label: "<label>.md" (English), "<label>.nl.md" (Dutch) and "<label>.png", as far as Wikipedia has them. An article
that is not clearly about that label is skipped, unless you gave its address. Look at the files, then copy them to qobuzbrowser/labels in LMS's prefs
folder. The texts are Wikipedia's (CC BY-SA 4.0: leave their last line in); a logo mostly belongs to its label, so keep those
to yourself.

Needs: Python 3 and a Mac (its own sips makes the logos square).
"""
import argparse
import hashlib
import json
import re
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

AGENT = 'label-files/1.0 (personal script)'
SIZE = 600      # a logo's width and height
MARGIN = 40     # the white round it
LONGEST = 6000  # of an article's history, in characters
HISTORY = {'en': ('history',), 'nl': ('geschiedenis',)}
SOURCE = {'en': '*Source: [Wikipedia]({url}), [CC BY-SA 4.0]({cc}), shortened*', 'nl': '*Bron: [Wikipedia]({url}), [CC BY-SA 4.0]({cc}), ingekort*'}
LICENCE = 'https://creativecommons.org/licenses/by-sa/4.0/'
LABEL = re.compile(r'\b(record|music|jazz|classical|sub|reissue)?[ -]?labels?\b|\brecord(ing)? compan|platenlabel|platenmaatschappij|muzieklabel', re.I)

OTHER = re.compile(r'\b(band|duo|trio|quartet|ensemble|orchestra|choir|singer|musician|composer|rapper|song|album|film|novel|(video )?game|city|town|village|'
                   r'muziekgroep|groep|orkest|koor|zanger(es)?|muzikant|componist|lied|nummer|roman|spel|stad|dorp|gemeente)\b', re.I)


class Stop(Exception):
    pass


def fetch(url, data=None, headers=None):
    """What an address gives; asked to slow down, it waits as long as the server says."""
    for turn in range(4):
        try:
            req = urllib.request.Request(url, data, {'User-Agent': AGENT, **(headers or {})})
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503) or turn == 3:
                raise Stop(f'{urllib.parse.urlsplit(url).netloc} says {e.code} {e.reason}')
            wait = e.headers.get('Retry-After', '')
            wait = int(wait) if wait.isdigit() else 5 * (turn + 1)
            if wait > 60:
                raise Stop(f'Wikipedia asks to wait {wait} seconds: try again later')
            print(f'  (Wikipedia asks to wait {wait} seconds)', file=sys.stderr)
            time.sleep(wait)
        except OSError as e:
            raise Stop(f'no answer from {urllib.parse.urlsplit(url).netloc} ({e})')


def kept(url):
    """The same, asked for once a day: Wikipedia allows a script only so many questions a minute"""
    store = Path(tempfile.gettempdir(), 'label-files')
    store.mkdir(exist_ok=True)
    file = store / hashlib.sha1(url.encode()).hexdigest()
    if not file.exists() or time.time() - file.stat().st_mtime > 86400:
        data = fetch(url)
        file.write_bytes(data)
        time.sleep(1)    # one at a time, without haste
    return file.read_bytes()


def wiki(lang, **params):
    params.update(format='json', formatversion=2)
    return json.loads(kept(f'https://{lang}.wikipedia.org/w/api.php?' + urllib.parse.urlencode(params)))


# ---------------------------------------------------------------- the text

class Markdown(HTMLParser):
    """An article's HTML as the Markdown the label page knows: headings, lists, bold, italic, links."""
    SKIP_TAGS = {'table', 'style', 'script', 'figure', 'sup', 'math', 'audio', 'video', 'dl', 'blockquote'}
    SKIP_CLASS = re.compile(r'\b(hatnote|navbox|noprint|metadata|mw-editsection|reference|reflist|references|thumb|gallery|IPA|ext-phonos|shortdescription|mw-empty-elt|toc|infobox|sidebar|ambox)\b')
    VOID = {'br', 'img', 'hr', 'input', 'link', 'meta', 'wbr', 'source', 'track', 'col', 'area', 'base', 'embed'}

    def __init__(self, lang):
        super().__init__()
        self.lang, self.blocks, self.text, self.kind = lang, [], '', None
        self.skip, self.open, self.link, self.bold, self.italic = 0, [], None, 0, 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in self.VOID:
            if tag == 'br' and not self.skip:
                self.text += ' '
            return
        self.open.append(tag)
        if self.skip:
            return
        if tag in self.SKIP_TAGS or self.SKIP_CLASS.search(a.get('class') or '') or 'display:none' in (a.get('style') or '').replace(' ', ''):
            self.skip = len(self.open)
        elif tag in ('p', 'li') or re.fullmatch('h[2-6]', tag):
            self.end()
            self.kind = tag
        elif tag == 'b':
            self.bold += 1
        elif tag == 'i':
            self.italic += 1
        elif tag == 'a':
            self.link = [a.get('href') or '' if 'new' not in (a.get('class') or '').split() else '', '']

    def handle_endtag(self, tag):
        if tag in self.VOID or tag not in self.open:
            return
        while self.open:
            last, depth = self.open.pop(), len(self.open) + 1
            if self.skip:
                if depth == self.skip:
                    self.skip = 0
            elif last in ('p', 'li') or re.fullmatch('h[2-6]', last):
                self.end()
            elif last == 'b':
                self.bold -= 1
            elif last == 'i':
                self.italic -= 1
            elif last == 'a' and self.link:
                (href, words), self.link = self.link, None
                words = re.sub(r'\s+', ' ', words).replace('[', '(').replace(']', ')')
                url = self.address(href)
                self.text += f'[{words}]({url})' if url and words.strip() else words
            if last == tag:
                break

    def handle_data(self, data):
        if self.skip:
            return
        if self.link:
            self.link[1] += data
            return
        mark = '**' if self.bold else '*' if self.italic else ''
        core = data.strip()
        if mark and core and '*' not in core:
            i = data.index(core)
            data = data[:i] + mark + core + mark + data[i + len(core):]
        self.text += data

    def address(self, href):
        if href.startswith('/wiki/'):
            href = f'https://{self.lang}.wikipedia.org' + href
        if not re.match('https?://', href):
            return ''
        return href.replace('(', '%28').replace(')', '%29')

    def end(self):
        text = re.sub(r'\s+', ' ', self.text).strip()
        text = re.sub(r'\(\s*[;,]?\s*\)', '', text)               # what a sound or a spelling left behind
        text = re.sub(r'\s+([,.;:)])', r'\1', re.sub(r'\(\s*[;,]\s*', '(', text))
        if text and self.kind:
            self.blocks.append((self.kind, re.sub(' {2,}', ' ', text)))
        self.text, self.kind = '', None

    def result(self, short):
        """The introduction; and the history, unless short: its paragraphs as far as LONGEST"""
        self.end()
        intro, history, part, size = [], [], 'intro', 0
        for kind, text in self.blocks:
            if kind == 'h2':
                part = 'history' if not history and re.split(r'\W', text.lower())[0] in HISTORY.get(self.lang, ()) else ''
            if part == 'intro':
                intro.append((kind, text))
            elif part and not short:
                size += len(re.sub(r'\]\([^)]*\)', '', text))
                if size > LONGEST:
                    break
                history.append((kind, text))
        out = ''
        blocks = intro + history
        # a heading with nothing under it goes: what it had is left out (a table, a gallery)
        blocks = [b for i, b in enumerate(blocks) if b[0][0] != 'h' or i + 1 < len(blocks) and (blocks[i + 1][0][0] != 'h' or blocks[i + 1][0] > b[0])]
        for i, (kind, text) in enumerate(blocks):
            after = blocks[i - 1][0] if i else ''
            out += ('' if not i else '\n' if kind == after == 'li' else '\n\n') + ('## ' if kind[0] == 'h' else '- ' if kind == 'li' else '') + text
        return out


def article(lang, title):
    """An article: its own title, its HTML"""
    p = wiki(lang, action='parse', page=title, prop='text', redirects=1, disabletoc=1, disableeditsection=1)['parse']
    return p['title'], p['text']


def text_of(lang, title, html, short):
    """The introduction of an article and its history, with the source under it"""
    m = Markdown(lang)
    m.feed(html)
    m.close()
    text = m.result(short)
    url = f'https://{lang}.wikipedia.org/wiki/' + urllib.parse.quote(title.replace(' ', '_'), safe="_,.!:'-/")
    return text + '\n\n' + SOURCE.get(lang, SOURCE['en']).format(url=url, cc=LICENCE) + '\n' if text else ''


# ---------------------------------------------------------------- the article

def find(lang, asked):
    """Of each label (asked: its name: the titles its article can have) the first that is an article about it: its page, and
    those that turned out to be about something else"""
    turned, pages = {}, {}
    every = list(dict.fromkeys(t for names in asked.values() for t in names))
    for i in range(0, len(every), 50):
        more = {}
        while True:
            r = wiki(lang, action='query', titles='|'.join(every[i:i + 50]), redirects=1, prop='extracts|pageimages|langlinks|pageprops', exintro=1,
                     explaintext=1, exlimit=20, piprop='name', pilicense='any', pilimit=50, lllang='nl' if lang == 'en' else 'en', lllimit=500, ppprop='disambiguation', **more)
            q = r.get('query', {})
            for k in ('normalized', 'redirects'):
                turned.update({x['from']: x['to'] for x in q.get(k, [])})
            for p in q.get('pages', []):
                pages.setdefault(p['title'], {}).update(p)
            more = r.get('continue')
            if not more:
                break
    out = {}
    for label, names in asked.items():
        out[label] = (None, [])
        for name in names:
            for _ in range(3):
                name = turned.get(name, name)
            p = pages.get(name, {})
            if not p.get('extract'):
                continue
            if 'disambiguation' not in p.get('pageprops', {}) and is_label(p, names):
                out[label] = (p, [])
                break
            if p['title'] not in out[label][1]:
                out[label][1].append(p['title'])
    return out


def given(lang, title):
    """The article the user pointed at, by language, with the English and the Dutch one it is linked to"""
    q = wiki(lang, action='query', titles=title, redirects=1, prop='info|pageimages|langlinks', piprop='name', pilicense='any', lllimit=500)['query']
    page = (q.get('pages') or [{}])[0]
    if 'pageid' not in page:
        return {}
    links = {x['lang']: {'title': x['title']} for x in page.get('langlinks', []) if x['lang'] in ('en', 'nl')}
    return {lang: page, **links}


def is_label(page, names):
    """About this label, not another company or its owner: its title has the label's name, and it says it is one: at once, or
    anywhere in the introduction where the title is the name itself and it doesn't start as a band or a town"""
    words = lambda s: re.findall(r'\w+', re.sub(r'\([^()]*\)', '', s).lower())
    title = words(page['title'])
    extra = {'records', 'record', 'recordings', 'music', 'classics', 'group', 'label', 'company', 'productions'}
    core = [w for w in title if w not in extra] or title
    asked = [words(n) for n in names]
    same = title in asked
    if not same and not any(core == ([w for w in a if w not in extra] or a) and not {'classics', 'classical'} & (set(title) ^ set(a)) for a in asked):
        return False
    first = first_sentence(page['extract'])
    says, other = LABEL.search(first), OTHER.search(first)
    if other and not (says and says.start() < other.start()):
        return False    # "a band, on the label ..."
    return bool(says or same and LABEL.search(page['extract']))


def first_sentence(text):
    text = re.sub(r'\([^()]*\)', '', text)
    m = re.match(r'.{40,}?[.!?](?=\s+[A-Z]|\s*$)', text, re.S)
    return (m.group() if m else text)[:400]


def titles(name):
    """What the article of a label can be called"""
    short = re.sub(r'\s*\([^()]*\)\s*$', '', name).strip()
    core = re.sub(r',?\s+(Ltd\.?|GmbH|Inc\.?|LLC|S\.?A\.?R\.?L\.?|B\.?V\.?)$', '', short, flags=re.I)
    group = re.sub(r'\s+Music Group$', '', core, flags=re.I)
    out = []
    for t in (f'{core} (record label)', f'{core} (label)', core, f'{core} Records', f'{group} Records', f'{core} (platenlabel)'):
        if t not in out:
            out.append(t)
    return out


# ---------------------------------------------------------------- the logo

def logo_of(lang, page, html, to):
    """The logo in the article's box, square on white; False where it has none (a photo isn't one)"""
    box = re.search(r'<table[^>]*infobox.*?</table>', html, re.S)
    found = [page.get('pageimage')] + [urllib.parse.unquote(x) for x in re.findall(r'/wiki/[^":]+:([^"?]+\.(?:svg|png|jpe?g|gif|webp))"', box.group() if box else '', re.I)]
    words = [w for w in re.findall(r'\w{3,}', page['title'].lower()) if w not in ('records', 'music', 'label', 'company')]
    named = lambda x: re.search('logo', x, re.I) or re.search(r'\.(svg|png)$', x, re.I) and any(w in x.lower() for w in words)
    # (not one of Wikipedia's own little pictures)
    file = next((x for x in found if x and named(x) and not re.search(r'nuvola|crystal|puzzle|commons|wiki|icon|flag|stub|edit-', x, re.I)), None)
    if not file:
        return False
    info = wiki(lang, action='query', titles='File:' + file, prop='imageinfo', iiprop='url|mime', iiurlwidth=SIZE, iiurlheight=SIZE)['query']['pages'][0].get('imageinfo')
    if not info:
        return False
    data = kept(info[0].get('thumburl') or info[0]['url'])
    with tempfile.TemporaryDirectory() as d:
        a, b = Path(d, 'a'), Path(d, 'b.png')
        a.write_bytes(data)
        inner = SIZE - 2 * MARGIN
        # by way of a jpeg, which has no see-through parts: a black logo stays readable on a dark page
        for cmd in (['-s', 'format', 'png', '-Z', str(inner), str(a), '--out', str(b)],
                    ['-s', 'format', 'jpeg', '-s', 'formatOptions', '95', '--padToHeightWidth', str(SIZE), str(SIZE), '--padColor', 'FFFFFF', str(b), '--out', str(a)],
                    ['-s', 'format', 'png', str(a), '--out', str(to)]):
            r = subprocess.run(['sips', *cmd], capture_output=True, text=True)
            if r.returncode or 'Error' in r.stderr:
                raise Stop('sips could not read the logo: ' + (r.stderr.strip().splitlines() or ['?'])[-1])
    return True


# ---------------------------------------------------------------- the labels of the favourites

def favourites(lms):
    """The labels of the albums among the user's Qobuz favourites, the most frequent first (read from LMS, nothing changed)"""
    lms = lms.rstrip('/') if '://' in lms else 'http://' + lms.rstrip('/')

    def ask(player, *cmd):
        body = json.dumps({'id': 1, 'method': 'slim.request', 'params': [player, list(cmd)]}).encode()
        return json.loads(fetch(lms + '/jsonrpc.js', body, {'Content-Type': 'application/json', 'Accept-Language': 'en'}))['result']

    players = ask('', 'serverstatus', 0, 50).get('players_loop') or []
    if not players:
        raise Stop('LMS has no player on: it needs one to read Qobuz')
    player = players[0]['playerid']
    words = {ask('', 'getstring', 'PLUGIN_QOBUZ_LABEL')['PLUGIN_QOBUZ_LABEL'], 'Music Label', 'Muzieklabel'}
    row_id = lambda x: str((x.get('params') or (x.get('actions') or {}).get('go', {}).get('params') or {}).get('item_id', ''))
    count = {}
    for group in ask(player, 'qobuzbrowser', 'items', 0, 50, 'menu:1', 'item_id:0-favourites').get('item_loop', []):
        rows = ask(player, 'qobuzbrowser', 'items', 0, 5000, 'menu:1', 'item_id:' + row_id(group)).get('item_loop', []) if row_id(group) else []
        for x in rows:
            if ':album:' not in str((x.get('presetParams') or {}).get('favorites_url')):
                continue
            for y in ask(player, 'qobuzbrowser', 'items', 0, 500, 'menu:1', 'item_id:' + (x.get('extid') or row_id(x))).get('item_loop', []):
                head, _, name = str(y.get('text', '')).partition(': ')
                if name and head in words:
                    count[name] = count.get(name, 0) + 1
    return sorted(count.items(), key=lambda x: (-x[1], x[0].lower()))


# ---------------------------------------------------------------- the work

def make(name, pages, other, folder, short, force):
    file = re.sub(r'[/\\:*?"<>|]', '-', name)
    done, there = [], []

    def put(ending, how):
        to = folder / (file + ending)
        if to.exists() and not force:
            there.append(to.name)
            return
        if how(to):
            done.append(to.name)

    read = {}

    def html_of(lang, title):
        if lang not in read:
            read[lang] = article(lang, title)
        return read[lang]

    # an article only linked to, which sends on to another one: its owner's, mostly
    pages = {lang: p for lang, p in pages.items() if 'pageid' in p or html_of(lang, p['title'])[0] == p['title']}

    def write(lang, title):
        def how(to):
            text = text_of(lang, *html_of(lang, title), short)
            if text:
                to.write_text(text, encoding='utf-8')
            return bool(text)
        return how

    for lang, page in pages.items():
        put('.md' if lang == 'en' else f'.{lang}.md', write(lang, page['title']))
    if pages:
        put('.png', lambda to: any(logo_of(lang, p, html_of(lang, p['title'])[1], to) for lang, p in pages.items()))

    ends = lambda files: ', '.join(x[len(file) + 1:] for x in files)
    if done or there:
        print(f'{name}: ' + '; '.join(x for x in (done and 'made ' + ends(done), there and 'left alone ' + ends(there),
                                                  not any(x.endswith('.png') for x in done + there) and 'no logo found') if x), flush=True)
    else:
        print(f'{name}: no article about this label found' + (f' (only {", ".join(other[:3])})' if other else ''), flush=True)
    return bool(done or there)


def make_all(labels, folder, short, force):
    asked, fixed = {}, {}
    for x in labels:
        url = re.search(r'https?://([a-z-]+)(?:\.m)?\.wikipedia\.org/wiki/([^?#]+)', x)
        name = (x[:url.start()] if url else x.partition('=')[0]).strip(' =')
        lang, title = (url[1], urllib.parse.unquote(url[2]).replace('_', ' ')) if url else ('en', x.partition('=')[2].strip())
        name = name or re.sub(r'\s*\([^()]*\)$', '', title)
        if '://' in x and not url:
            print(f'{x}: not the address of a Wikipedia article')
        elif title:
            fixed[name] = given(lang, title)
        elif name:
            asked[name] = titles(name)
    english = find('en', asked)
    # Dutch: the article the English one points to; without an English one, by the label's name
    dutch = find('nl', {n: asked[n] for n, (p, _) in english.items() if not p})
    out = [make(n, pages, [], folder, short, force) for n, pages in fixed.items()]
    for n in asked:
        (en, not_en), (nl, not_nl) = english[n], dutch.get(n, (None, []))
        nl = nl or next(({'title': x['title']} for x in (en or {}).get('langlinks', [])), None)
        out.append(make(n, {k: p for k, p in (('en', en), ('nl', nl)) if p}, list(dict.fromkeys(not_en + not_nl)), folder, short, force))
    return out


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('labels', nargs='*')
    p.add_argument('--list', metavar='LMS')
    p.add_argument('--to', metavar='FOLDER', default=str(Path.home() / 'Documents' / 'Qobuz labels'))
    p.add_argument('--short', action='store_true')
    p.add_argument('--force', action='store_true')
    a = p.parse_args()
    try:
        if a.list:
            for name, n in favourites(a.list):
                print(f'{n:4}  {name}')
            return 0
        if not a.labels:
            p.print_help()
            return 1
        folder = Path(a.to).expanduser()
        folder.mkdir(parents=True, exist_ok=True)
        found = make_all(a.labels, folder, a.short, a.force)
        print(f'\n{sum(found)} of {len(found)} labels, in {folder}')
        return 0
    except Stop as e:
        sys.exit(f'Stopped: {e}')


if __name__ == '__main__':
    sys.exit(main())
