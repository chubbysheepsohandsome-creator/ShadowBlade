import json,base64,re,os,subprocess
B=os.path.dirname(os.path.abspath(__file__))+'/'
sh=open(B+'src/shell2.html').read();js=''.join(open(B+'src/'+f).read()+'\n' for f in ['data.js','story.js','part2data.js','part2.js','core.js','deco.js','deco2.js','render.js','meta.js','world.js'])
b64=lambda f:base64.b64encode(open(f,'rb').read()).decode()
frames=json.load(open(B+'assets/atlas.json'))
bg={f[:-5]:'data:image/webp;base64,'+b64(B+'assets/'+f) for f in sorted(os.listdir(B+'assets')) if f.endswith('.webp') and f!='atlas.webp'}
snd={f[:-4]:b64(B+'snd/'+f) for f in sorted(os.listdir(B+'snd'))}
ic=json.load(open(B+'node_modules/@iconify-json/game-icons/icons.json'))['icons']
names=set(n for n in re.findall(r"'([a-z0-9-]+)'",js) if n in ic)
icons={n:ic[n]['body'] for n in names if n in ic}
missing=[n for n in names if n not in ic];print('icons',len(icons),'missing',missing)
# font subset
chars=set(sh+js)
txt=''.join(sorted(c for c in chars if ord(c)>32))+''.join(chr(i) for i in range(32,127))+'·、，。！？：；“”（）【】★…—0123456789'
open('/tmp/chars.txt','w').write(txt)
if not os.path.exists('/tmp/sb900.ttf') and os.path.exists(B+'font/sb900.ttf'):
    import shutil;shutil.copy(B+'font/sb900.ttf','/tmp/sb900.ttf')
if not os.path.exists('/tmp/sb900.ttf'):
    subprocess.run(['python3','-m','fontTools.varLib.instancer','/home/claude/dl/font/NotoSerifSC.ttf','wght=900','-o','/tmp/sb900.ttf'],check=True,capture_output=True)
subprocess.run(['pyftsubset','/tmp/sb900.ttf','--text-file=/tmp/chars.txt','--flavor=woff2','--output-file=/tmp/sb.woff2','--layout-features=*'],check=True)
out=sh.replace('__FONT__',b64('/tmp/sb.woff2')).replace('__ATLAS__',b64(B+'assets/atlas.webp')).replace('__FRAMES__',json.dumps(frames)).replace('__BG__',json.dumps(bg)).replace('__SND__',json.dumps(snd)).replace('__ICONS__',json.dumps(icons)).replace('__GAME__',js)
os.makedirs(B+'dist',exist_ok=True);open(B+'dist/index.html','w').write(out)
print('index.html',len(out)//1024,'KB','font',os.path.getsize('/tmp/sb.woff2')//1024,'KB')
