#!/usr/bin/env python3
"""Convert the downloaded zoeytian.com (WordPress/Elementor) pages into Quartz/Obsidian notes.
Run from the zoeytian-site folder:  python3 _tools/convert.py
- content/<slug>.md      one note per page (original layout HTML, local images)
- content/images/...     all images
- quartz/static/wp/...   the original stylesheets + fonts (site.css + one per page)
- _tools/chrome.html     the original header + footer (goes into quartz.config.yaml)
"""
import os, re, json, glob, shutil, html
from bs4 import BeautifulSoup, Comment

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
DL = os.path.join(ROOT, '_download')
CONTENT = os.path.join(ROOT, 'content')
STATIC = os.path.join(ROOT, 'quartz', 'static', 'wp')
IMGDIR = os.path.join(CONTENT, 'images')
SITE = 'https://zoeytian.com'

os.makedirs(STATIC, exist_ok=True); os.makedirs(os.path.join(STATIC, 'fonts'), exist_ok=True)

# ---------------- images ----------------
local_imgs = set()
for p in glob.glob(os.path.join(DL, 'images', '**', '*'), recursive=True):
    if os.path.isfile(p) and os.path.getsize(p) > 0:
        local_imgs.add(os.path.relpath(p, os.path.join(DL, 'images')))
missing = set()
def img_path(rel):
    """uploads-relative path (maybe sized) -> /images/... using the full-size file we downloaded"""
    full = re.sub(r'-\d+x\d+(\.[A-Za-z0-9]+)$', r'\1', rel)
    for cand in (full, rel):
        if cand in local_imgs: return '/images/' + cand.lower()   # Quartz publishes asset names in lowercase
    missing.add(rel); return '/images/' + full.lower()

UP = re.compile(r'https?:(?:\\?/){2}(?:www\.)?zoeytian\.com(?:\\?/)wp-content(?:\\?/)uploads(?:\\?/)((?:[^"\'\s)<>?,\\]|\\/)+?\.(?:jpe?g|png|webp|gif|svg|avif|mp4|webm))', re.I)
def fix_uploads(s, escaped_ok=True):
    def r(m):
        rel = m.group(1).replace('\\/', '/')
        out = img_path(rel)
        return out.replace('/', '\\/') if '\\/' in m.group(0) else out
    return UP.sub(r, s)

PAGE = re.compile(r'https?://(?:www\.)?zoeytian\.com/([a-z0-9-]+)/?(?=["\'#])')
def fix_pages(s):
    s = PAGE.sub(lambda m: '/' + m.group(1) if m.group(1) not in ('wp-content', 'wp-includes', 'wp-json') else m.group(0), s)
    s = re.sub(r'https?://(?:www\.)?zoeytian\.com/?(?=["\'#])', '/', s)
    return s

# ---------------- stylesheets ----------------
def local_asset(url):
    u = url.split('?')[0]
    m = re.match(r'https?://(?:www\.)?zoeytian\.com/wp-content/(.+)$', u)
    if not m: return None
    rel = m.group(1)
    for base in (os.path.join(DL, 'assets'), ):
        p = os.path.join(base, rel)
        if os.path.exists(p): return p
    if rel.startswith('uploads/elementor/css/'):
        p = os.path.join(DL, 'css', os.path.basename(rel))
        if os.path.exists(p): return p
    return None

def fix_css(text, src_url):
    # absolute upload urls -> /images ; fonts -> /static/wp/fonts
    def furl(m):
        raw = m.group(1).strip('\'"')
        if raw.startswith('data:'): return m.group(0)
        if re.search(r'\.(woff2?|ttf|otf)(\?|$)', raw):
            name = os.path.basename(raw.split('?')[0])
            src = None
            for cand in glob.glob(os.path.join(DL, 'assets', '**', name), recursive=True): src = cand; break
            if src:
                shutil.copy(src, os.path.join(STATIC, 'fonts', name)); return 'url("/static/wp/fonts/%s")' % name
            return m.group(0)
        if 'zoeytian.com' in raw:
            return 'url("%s")' % fix_uploads(raw)
        return m.group(0)
    return re.sub(r'url\(([^)]+)\)', furl, text)

pages = {os.path.basename(p)[:-5]: p for p in glob.glob(os.path.join(DL, 'pages', '*.html'))}
soups = {k: BeautifulSoup(open(v, encoding='utf-8').read(), 'html.parser') for k, v in pages.items()}

SKIP_CSS = ('cleantalk', 'fontawesome', 'wp-emoji')
CHROME_POSTS = set()
common, seen = [], set()
page_css = {}
for slug, s in soups.items():
    own = []
    for l in s.find_all('link', rel='stylesheet'):
        href = l.get('href', '')
        if any(k in href for k in SKIP_CSS) or 'zoeytian.com' not in href: continue
        name = href.split('?')[0]
        if re.search(r'/elementor/css/post-\d+\.css$', name):
            own.append(name); continue
        if name not in seen: seen.add(name); common.append(name)
    page_css[slug] = own
# header/footer/kit/single-template css are on every page -> common
from collections import Counter
cnt = Counter(c for v in page_css.values() for c in v)
shared_posts = [c for c, n in cnt.items() if n > 1]
for slug in page_css: page_css[slug] = [c for c in page_css[slug] if c not in shared_posts]

def read_css(url):
    p = local_asset(url)
    if not p: print('  ! css not downloaded:', url); return ''
    return fix_css(open(p, encoding='utf-8', errors='ignore').read(), url)

home = soups['home']
inline = {st.get('id'): st.get_text() for st in home.head.find_all('style')}
order_first = [c for c in common if '/themes/' in c]
order_rest = [c for c in common if '/themes/' not in c]
parts = ['@import url("https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,100..900;1,100..900&display=swap");\n']
parts += ['/* %s */\n%s\n' % (c.split('wp-content/')[-1], read_css(c)) for c in order_first]
parts.append(fix_css(inline.get('global-styles-inline-css', ''), SITE))
parts += ['/* %s */\n%s\n' % (c.split('wp-content/')[-1], read_css(c)) for c in order_rest]
for k in ('elementor-pro-custom-fonts-inline-css',):
    parts.append('/* %s */\n%s\n' % (k, fix_css(inline.get(k, ''), SITE)))
for c in shared_posts:
    parts.append('/* %s */\n%s\n' % (c.split('/')[-1], read_css(c)))
for k, v in inline.items():
    if k in (None, 'wp-custom-css'):
        parts.append('/* inline %s */\n%s\n' % (k, fix_css(v, SITE)))
open(os.path.join(STATIC, 'site.css'), 'w').write('\n'.join(parts))
for slug, lst in page_css.items():
    for c in lst:
        open(os.path.join(STATIC, os.path.basename(c)), 'w').write(read_css(c))

# ---------------- HTML cleanup ----------------
def clean(el):
    for c in el.find_all(string=lambda t: isinstance(t, Comment)): c.extract()
    # custom cursor widget removed (regular cursor wanted)
    for w in el.select('[data-widget_type="ucaddon_custom_cursor.default"]'): w.decompose()
    for t in el.find_all(True):
        for a in ('srcset', 'sizes'):
            if a in t.attrs: del t.attrs[a]
        if t.name == 'img': t['loading'] = t.get('loading', 'lazy')
        cls = t.get('class') or []
        t['class'] = [c for c in cls if c not in ('current-menu-item', 'elementor-item-active', 'current_page_item')] if cls else cls
        if not t['class']: del t.attrs['class']
    return el

def one_line(s):
    s = re.sub(r'>\s+<', '><', s)
    s = re.sub(r'\n\s*', ' ', s)
    return s.strip()

def finalize(s):
    return fix_pages(fix_uploads(s))

# ---------------- header + footer (shared chrome) ----------------
hdr = clean(home.find('header', class_='elementor-location-header'))
ftr = clean(home.find('footer', class_='elementor-location-footer'))
cursor_js = ''
for sc in home.find_all('script'):
    if sc.get('id') == 'ue_script_custom_cursor-js-after': cursor_js = sc.get_text()
# font-awesome links inside widgets -> CDN
def fa_cdn(s):
    s = re.sub(r'<link[^>]+fontawesome-v4-shims[^>]*>', '', s)
    return re.sub(r'href="[^"]*fontawesome-all\.min\.css"', 'href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css"', s)
chrome = one_line('<div class="elementor-kit-4 zt-top">' + finalize(fa_cdn(str(hdr))) + '</div><div class="elementor-kit-4 zt-bottom">' + finalize(fa_cdn(str(ftr))) + '</div>')
chrome = chrome.replace('ALL RIGHT RESERVED', 'ALL RIGHTS RESERVED')
open(os.path.join(ROOT, '_tools', 'chrome.html'), 'w').write(chrome)
open(os.path.join(ROOT, '_tools', 'cursor.js'), 'w').write(cursor_js)

# ---------------- pages -> notes ----------------
for old in ('index.md', 'services.md', 'contact.md'):
    pass
written = []
for slug, s in sorted(soups.items()):
    body = s.body
    main = [t for t in body.find_all(recursive=False)
            if t.name in ('div', 'main') and 'elementor' in (t.get('class') or [])
            and not set(t.get('class') or []) & {'elementor-location-header', 'elementor-location-footer'}]
    if not main: print('  ! no main content in', slug); continue
    htmlbits = ''.join(fa_cdn(str(clean(m))) for m in main)
    title = (s.title.get_text() if s.title else slug).replace(' – Zoey Tian', '').replace(' - Zoey Tian', '').strip()
    if slug == 'home': title = 'Zoey Tian'
    desc = s.find('meta', attrs={'name': 'description'})
    pin = ''.join(st.get_text() for st in s.head.find_all('style') if st.get('id') == 'elementor-frontend-inline-css')
    extra = []
    if pin.strip():
        open(os.path.join(STATIC, 'page-%s.css' % slug), 'w').write(fix_css(pin, SITE)); extra = ['page-%s.css' % slug]
    links = '<link rel="stylesheet" href="/static/wp/site.css">' + ''.join(
        '<link rel="stylesheet" href="/static/wp/%s">' % x for x in [os.path.basename(c) for c in page_css.get(slug, [])] + extra)
    note = '---\ntitle: %s\n' % json.dumps(title)
    if desc and desc.get('content'): note += 'description: %s\n' % json.dumps(desc['content'])
    note += 'cssclasses:\n  - wp-page\n---\n\n' + one_line(links + '<div class="elementor-kit-4 zt-main">' + finalize(htmlbits) + '</div>') + '\n'
    if slug == 'home':   # hero video: use the trimmed 23-second loop (made with ffmpeg from 0:30-0:53 of sequence-01.mp4)
        note = note.replace('"background_video_link":"\\/images\\/2023\\/05\\/sequence-01.mp4","background_video_start":30,"background_video_end":53',
                            '"background_video_link":"\\/images\\/2023\\/05\\/sequence-01-loop.mp4","background_video_start":0,"background_video_end":0')
    note = note.replace('Social Meida', 'Social Media')   # typo on the old site
    name = 'index' if slug == 'home' else slug
    open(os.path.join(CONTENT, name + '.md'), 'w', encoding='utf-8').write(note)
    written.append(name)

# ---------------- copy images ----------------
n = 0
SKIP_COPY = {'2023/05/sequence-01.mp4'}   # replaced by the trimmed sequence-01-loop.mp4
for rel in local_imgs:
    if rel.lower() in SKIP_COPY: continue
    dst = os.path.join(IMGDIR, rel.lower())
    if not os.path.exists(dst) or os.path.getsize(dst) != os.path.getsize(os.path.join(DL, 'images', rel)):
        os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copy2(os.path.join(DL, 'images', rel), dst); n += 1
print('notes:', len(written), '| images copied:', n, 'of', len(local_imgs), '| missing refs:', len(missing))
for m in sorted(missing)[:20]: print('  missing', m)
