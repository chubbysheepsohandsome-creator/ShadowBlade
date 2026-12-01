# Runs on GitHub Actions. Reads every Commons title used by the radio (RADIO table in brisbane-src/src/main.js),
# keeps it only if Commons lists it as public domain, converts it to a small mono MP3 and stores it as
# brisbane/radio/wm/<slug>.mp3 so the game can play it offline after first use.
import json, os, re, subprocess, time, urllib.error, urllib.parse, urllib.request
UA = {'User-Agent': 'BrisbaneNightDriveRadio/1.0 (GitHub Actions; github.com/chubbysheepsohandsome-creator/ShadowBlade)'}
def get(url, timeout=120):
    # polite: Wikimedia rate-limits bursts; back off on 429/5xx
    for i in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout) as r: return r.read()
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504): time.sleep(int(e.headers.get('Retry-After') or 0) or 15 * (i + 1)); continue
            raise
    raise RuntimeError('gave up: ' + url)
def slug(t): return re.sub(r'^_|_$', '', re.sub(r'[^a-z0-9]+', '_', re.sub(r'\.[^.]+$', '', t).lower()))[:60]
src = open('brisbane-src/src/main.js', encoding='utf-8').read()
titles = []
for m in re.finditer(r"\{ f: (['\"])(.*?)\1, n:", src):
    t = m.group(2).replace("\\'", "'").replace('\\"', '"')
    if t not in titles: titles.append(t)
os.makedirs('brisbane/radio/wm', exist_ok=True)
idxp = 'brisbane/radio/wm/index.json'
done = json.load(open(idxp)) if os.path.exists(idxp) else {}
for t in titles:
  try:
    out = f'brisbane/radio/wm/{slug(t)}.mp3'
    if os.path.exists(out): done[t] = slug(t); continue
    time.sleep(4)
    q = urllib.parse.urlencode({'action': 'query', 'format': 'json', 'titles': 'File:' + t, 'prop': 'imageinfo', 'iiprop': 'url|extmetadata', 'iiextmetadatafilter': 'LicenseShortName'})
    d = json.loads(get('https://commons.wikimedia.org/w/api.php?' + q, 60))
    page = next(iter(d['query']['pages'].values()))
    if 'imageinfo' not in page: print('MISSING', t); continue
    ii = page['imageinfo'][0]; lic = ii.get('extmetadata', {}).get('LicenseShortName', {}).get('value', '')
    if not re.search(r'public domain', lic, re.I): print('SKIP (licence)', lic, t); continue
    open('/tmp/src.bin', 'wb').write(get(ii['url'].split('?')[0], 300))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/src.bin', '-ac', '1', '-ar', '22050', '-af', 'highpass=f=60,lowpass=f=8000,loudnorm=I=-18:TP=-2', '-b:a', '48k', out], check=True)
    done[t] = slug(t); print('OK', t, os.path.getsize(out))
    json.dump(done, open(idxp, 'w'), ensure_ascii=False, indent=1)
  except Exception as e:
    print('FAILED (will retry next run)', t, e)
json.dump(done, open(idxp, 'w'), ensure_ascii=False, indent=1)
