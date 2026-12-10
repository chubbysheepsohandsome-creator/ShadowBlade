import subprocess,os,json,shutil
if os.path.exists('/tmp/b3d.js'): os.remove('/tmp/b3d.js')  # never embed a stale bundle
r=subprocess.run(['node_modules/.bin/esbuild','src/main.js','--bundle','--minify','--format=esm','--target=es2022','--outfile=/tmp/b3d.js'],capture_output=True,text=True)
print(r.stderr[-2000:])
if r.returncode!=0 or not os.path.exists('/tmp/b3d.js'): raise SystemExit('esbuild failed - dist not written')
js=open('/tmp/b3d.js').read().replace('</script','<\\/script')
import base64
kb=base64.b64encode(open('assets/kenney.glb','rb').read()).decode()
import json as _j
snd={f[:-4]:base64.b64encode(open('snd/'+f,'rb').read()).decode() for f in sorted(os.listdir('snd')) if f.endswith('.mp3') and f not in ('engine2.mp3','accel.mp3')}
hq={f[4:-4]:base64.b64encode(open('assets/'+f,'rb').read()).decode() for f in sorted(os.listdir('assets')) if f.startswith('car_') and f.endswith('.glb')}
h=open('src/shell.html').read().replace('<script>__GAME__</script>','<script>window.KENNEY_B64="'+kb+'";window.CAR_HQ='+_j.dumps(hq)+';window.SND='+_j.dumps(snd)+'</script><script type="module">'+js+'</script>')
os.makedirs('dist',exist_ok=True);open('dist/index.html','w').write(h)
print('index.html',len(h)//1024,'KB')
