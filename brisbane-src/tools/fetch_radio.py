# Runs on GitHub Actions. Reads every Commons title used by the radio (RADIO table in brisbane-src/src/main.js),
# keeps it only if Commons lists it as public domain, converts it to a small mono MP3 and stores it as
# brisbane/radio/wm/<slug>.mp3 so the game can play it offline after first use.
import json, os, re, subprocess, urllib.parse, urllib.request
UA = {'User-Agent': 'BrisbaneNightDriveRadio/1.0 (GitHub Actions; github.com/chubbysheepsohandsome-creator/ShadowBlade)'}
def slug(t): return re.sub(r'^_|_$', '', re.sub(r'[^a-z0-9]+', '_', re.sub(r'\.[^.]+$', '', t).lower()))[:60]
src = open('brisbane-src/src/main.js', encoding='utf-8').read()
titles = []
for m in re.finditer(r"\{ f: (['\"])(.*?)\1, n:", src):
    t = m.group(2).replace("\\'", "'").replace('\\"', '"')
    if t not in titles: titles.append(t)
os.makedirs('brisbane/radio/wm', exist_ok=True)
done = {}
for t in titles:
    out = f'brisbane/radio/wm/{slug(t)}.mp3'
    if os.path.exists(out): done[t] = slug(t); continue
    q = urllib.parse.urlencode({'action': 'query', 'format': 'json', 'titles': 'File:' + t, 'prop': 'imageinfo', 'iiprop': 'url|extmetadata', 'iiextmetadatafilter': 'LicenseShortName'})
    with urllib.request.urlopen(urllib.request.Request('https://commons.wikimedia.org/w/api.php?' + q, headers=UA), timeout=60) as r: d = json.load(r)
    page = next(iter(d['query']['pages'].values()))
    if 'imageinfo' not in page: print('MISSING', t); continue
    ii = page['imageinfo'][0]; lic = ii.get('extmetadata', {}).get('LicenseShortName', {}).get('value', '')
    if not re.search(r'public domain', lic, re.I): print('SKIP (licence)', lic, t); continue
    with urllib.request.urlopen(urllib.request.Request(ii['url'], headers=UA), timeout=300) as r, open('/tmp/src.bin', 'wb') as f: f.write(r.read())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/src.bin', '-ac', '1', '-ar', '22050', '-af', 'highpass=f=60,lowpass=f=8000,loudnorm=I=-18:TP=-2', '-b:a', '48k', out], check=True)
    done[t] = slug(t); print('OK', t, os.path.getsize(out))
json.dump(done, open('brisbane/radio/wm/index.json', 'w'), ensure_ascii=False, indent=1)
