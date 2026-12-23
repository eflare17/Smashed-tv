# python build.py : makes game/index.html (from src/Smashed-b332.html + src/patch.py) and game/view3d.js (from src/*.js + src/asm.py), then checks every script reads
import os, sys, glob, runpy, shutil, subprocess, warnings
os.chdir(os.path.dirname(os.path.abspath(__file__))); warnings.simplefilter('ignore')
runpy.run_path('src/patch.py'); runpy.run_path('src/asm.py')
node = shutil.which('node'); bad = 0
for f in sorted(glob.glob('game/*.js')):
    if node and subprocess.run([node, '--check', f]).returncode: print('BAD', f); bad = 1
print('built' if not bad else 'NOT RIGHT'); sys.exit(bad)
