# Build the single-file game: python3 build.py
t = open('src/template.html', encoding='utf8').read()
e = open('src/engine.js', encoding='utf8').read()
open('index.html', 'w', encoding='utf8').write(t.replace('/*ENGINE*/', e))
print('built index.html')
