"""Refresh the static Naver feed. Run from the repository root."""
import hashlib
import json
import re
import urllib.request
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from html import escape
from html.parser import HTMLParser
from pathlib import Path
from xml.etree import ElementTree as ET

RSS = 'https://rss.blog.naver.com/oppo469.xml'
KST = timezone(timedelta(hours=9))
PREFIX = 'window.BLOG_POSTS = '
DATA = Path('blog-data.js')
ARCHIVE = Path('blog/archive')


class Text(HTMLParser):
    def __init__(self, value):
        super().__init__()
        self.parts = []
        self.thumb = ''
        self.skip = False
        self.feed(value)
        self.close()
        self.value = ' '.join(' '.join(self.parts).split()).replace('빗물이 세는', '빗물이 새는')

    def handle_starttag(self, tag, attrs):
        if tag in ('script', 'style'):
            self.skip = True
        if tag == 'img' and not self.thumb:
            src = dict(attrs).get('src') or ''
            if re.fullmatch(r'https://blogthumb\.pstatic\.net/[\w%./?=&+,~-]{1,2000}', src):
                self.thumb = src

    def handle_endtag(self, tag):
        if tag in ('script', 'style'):
            self.skip = False

    def handle_data(self, data):
        if not self.skip:
            self.parts.append(data)


def classify(title):
    # Explicit work takes precedence over materials or secondary damage.
    work = set()
    if re.search(r'옥상\s*방수', title):
        work.add('옥상방수')
    if re.search(r'(?:빗|처마|지붕)?\s*물\s*받이|[물선]\s*홈통', title):
        work.add('빗물받이')
    if work:
        return work.pop() if len(work) == 1 else ''
    if re.search(r'외벽\s*(?:단열|공사|마감|방수)', title):
        return '외벽'
    materials = set(re.findall(r'칼라강판|징크|기와(?!집)', title.replace('칼라강판기와', '칼라강판')))
    if materials:
        return materials.pop() if len(materials) == 1 else ''
    return '외벽' if '외벽' in title else ''


def parse(raw):
    if len(raw) > 2_000_000 or '<!DOCTYPE' in raw.decode('utf-8').upper():
        raise ValueError('Unexpected RSS size or DTD')
    root = ET.fromstring(raw)
    items = root.findall('channel/item')
    if root.tag != 'rss' or not items:
        raise ValueError('No RSS items')
    posts = {}
    for item in items:
        link = item.findtext('link', '').split('?')[0]
        title = Text(item.findtext('title', '')).value
        desc = Text(item.findtext('description', ''))
        date = parsedate_to_datetime(item.findtext('pubDate', ''))
        if (not re.fullmatch(r'https://blog\.naver\.com/oppo469/\d{8,15}', link)
                or link in posts or not title or len(title) > 300 or not desc.value or not date.tzinfo):
            raise ValueError('Invalid RSS entry')
        summary = desc.value.removeprefix(title).strip()
        summary = re.split(r'(?<=[.!?])\s', summary, 1)[0]
        region = re.match(r'^(?:고양\s+)?(일산|남양주|양주|동두천|포천|연천|의정부|철원|파주|노원)(?:시|군|구)?(?:\s|,|$)', title)
        service = classify(title)
        posts[link] = dict(title=title, link=link, summary=summary[:110] + ('…' if len(summary)>110 else ''),
                           thumb=desc.thumb, date=date.astimezone(KST).isoformat(),
                           region=region[1] if region else '', service=service)
    return posts


def cards(posts):
    result = []
    for post in posts[:3]:
        title, link, thumb, date = (escape(post[k]) for k in ('title','link','thumb','date'))
        img = f'<img src="{thumb}" alt="{title}" loading="lazy" referrerpolicy="no-referrer">' if thumb else ''
        result.append(f'<a class="post" href="{link}" target="_blank" rel="noopener">'
                      f'<div class="post-thumb">{img}</div><h3>{title}</h3>'
                      f'<time datetime="{date}">{date[:10].replace("-", ".")}</time></a>')
    return '\n'.join(result)


def related(posts, html):
    # Match the three links per service rendered by app.js.
    return [[(p['link'], p['title'], p['thumb']) for p in posts[:50]
             if p['service'] == service][:3]
            for service in re.findall(r'class="svc-cases" data-service="([^"]+)"', html)]


def refresh(raw):
    incoming = parse(raw)
    data = DATA.read_text(encoding='utf8')
    old = json.JSONDecoder().raw_decode(data.split(PREFIX, 1)[1])[0]
    for path in sorted(ARCHIVE.glob('*.json')):
        old.extend(json.loads(path.read_text(encoding='utf8')))
    merged = {p['link']:dict(p, service=p['service'] or classify(p['title'])) for p in old}
    for link, post in incoming.items():
        previous = merged.get(link)
        if not previous or (previous['title'],previous['date']) != (post['title'],post['date']):
            merged[link] = post
    posts = sorted(merged.values(), key=lambda p:p['date'], reverse=True)
    if posts == old:
        return
    outputs = {}
    sitemap = Path('sitemap.xml')
    xml = sitemap.read_text(encoding='utf8')
    today = datetime.now(KST).date().isoformat()
    chunks = []
    for i in range(50, len(posts), 50):
        path = ARCHIVE / f'{i//50:05}.json'
        outputs[path] = json.dumps(posts[i:i+50], ensure_ascii=False) + '\n'
        chunks.append(path.name + '?v=' + digest(outputs[path]))
    outputs[DATA] = ('// Generated by .github/scripts/blog.py\n' + PREFIX
                     + json.dumps(posts[:50], ensure_ascii=False, indent=2) + ';\n'
                     + 'window.BLOG_ARCHIVE = ' + json.dumps(chunks) + ';\n')
    for page in ('index.html','blog/index.html','cases/index.html','service/index.html'):
        path = Path(page)
        html = path.read_text(encoding='utf8')
        html, n = re.subn(r'blog-data\.js\?v=[\w-]+', 'blog-data.js?v='+digest(outputs[DATA]), html)
        if n != 1:
            raise ValueError(page)
        if page != 'service/index.html':
            html, n = re.subn(r'<!-- rss:start -->.*?<!-- rss:end -->',
                              lambda _: '<!-- rss:start -->'+cards(posts)+'<!-- rss:end -->', html, flags=re.S)
            if n != 1:
                raise ValueError(page)
        outputs[path] = html
        # Ignore cache-only changes. The blog includes the entire archive.
        if page == 'service/index.html':
            changed = related(posts, html) != related(old, html)
        else:
            changed = page == 'blog/index.html' or posts[:3] != old[:3]
        if changed:
            url = 'https://shinsedaeroof.com/' + page.removesuffix('index.html')
            pattern = re.escape(f'<loc>{url}</loc>') + r'<lastmod>\d{4}-\d{2}-\d{2}</lastmod>'
            xml, n = re.subn(pattern, f'<loc>{url}</loc><lastmod>{today}</lastmod>', xml)
            if n != 1:
                raise ValueError(url)
    ET.fromstring(xml)
    outputs[sitemap] = xml
    ARCHIVE.mkdir(exist_ok=True)
    for path, content in outputs.items():
        path.write_bytes(content.encode('utf8'))


def digest(content):
    return hashlib.sha256(content.encode()).hexdigest()[:12]


def collect():
    with urllib.request.urlopen(RSS, timeout=20) as response:
        if response.status != 200:
            raise ValueError(response.status)
        refresh(response.read(2_000_001))


if __name__ == '__main__':
    collect()
