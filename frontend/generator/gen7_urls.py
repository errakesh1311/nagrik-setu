# v7: clean URLs. After the build, rewrite every link to a page without ".html"
# (about.html -> /about, index.html -> /). Set CLEAN_URLS=0 to keep .html links
# (needed only for previewing the files directly from disk).
import re as _re7

def clean_urls():
    if os.environ.get('CLEAN_URLS', '1') == '0':
        return
    pages = {f[:-5] for f in os.listdir(OUT) if f.endswith('.html')}
    dom = DOMAIN.rstrip('/')
    host = _re7.sub(r'^https?://', '', dom)
    to = lambda name: '/' if name == 'index' else '/' + name
    # 1) absolute URLs, also inside encoded share links: bharatscheme.com/about.html -> bharatscheme.com/about
    abs_re = _re7.compile(_re7.escape(host) + r'/([a-z0-9][a-z0-9-]*)\.html')
    # 2) relative links: "about.html", 'blog.html#x', `service-${k}.html`
    rel_re = _re7.compile(r'(?<![\w/.%-])([a-z0-9][a-z0-9-]*)\.html(?=[?#"\'`\s)<,;]|$)')
    dyn_re = _re7.compile(r'`([a-z-]+)-\$\{([^}]+)\}\.html')
    n = 0
    for f in os.listdir(OUT):
        if not f.endswith(('.html', '.js', '.xml')):
            continue
        p = os.path.join(OUT, f)
        t = open(p, encoding='utf-8').read(); o = t
        t = abs_re.sub(lambda m: host + ('' if m.group(1) == 'index' else '/' + m.group(1)) if m.group(1) in pages else m.group(0), t)
        t = rel_re.sub(lambda m: to(m.group(1)) if m.group(1) in pages else m.group(0), t)
        t = dyn_re.sub(lambda m: f'`/{m.group(1)}-${{{m.group(2)}}}', t)
        if t != o:
            open(p, 'w', encoding='utf-8').write(t); n += 1
    # Apache fallback (if the site is ever uploaded as plain files instead of running server.js)
    open(os.path.join(OUT, '.htaccess'), 'w').write('''Options -MultiViews
RewriteEngine On
# /about.html -> /about (permanent)
RewriteCond %{THE_REQUEST} \\s/+(.+?)\\.html[\\s?] [NC]
RewriteRule ^ /%1 [R=301,L,NE]
RewriteRule ^index$ / [R=301,L]
# /about -> about.html
RewriteCond %{REQUEST_FILENAME} !-d
RewriteCond %{REQUEST_FILENAME}.html -f
RewriteRule ^(.+?)/?$ $1.html [L]
ErrorDocument 404 /
''')
    print('clean URLs:', n, 'files rewritten')
