import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'gen.py')).read()
src = src[:src.index("shutil.copy(os.path.join(here, 'site.css')")]
G = {'__file__': os.path.join(HERE, 'gen.py'), '__name__': 'gen3'}
exec(compile(src, 'gen.py', 'exec'), G)
exec(compile(open(os.path.join(HERE, 'gen3_body.py')).read(), 'gen3_body.py', 'exec'), G)
