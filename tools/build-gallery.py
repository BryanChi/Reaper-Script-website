"""Build the website gallery from FXD_ROOT, REAPER_ROOT and gallery-draw.py's output (requires cwebp)."""
import os, re, json, subprocess, hashlib
from gallery_batch import accepted
from gallery_dates import add_dates
from pathlib import Path

repo = Path(os.environ['FXD_ROOT'])
res = Path(os.environ['REAPER_ROOT'])
src = repo/'BryanChi_FX_Devices/src'
ui = repo/'Native Plugins/FXD UI/build'
draw = Path(os.environ.get('GALLERY_OUT','/tmp/fxd-draw'))
dest = Path('fx-devices/gallery')
dest.mkdir(exist_ok=True)
photos = {}
makers = {}
for slot in sorted((res/'FXD Layouts 60').glob('[0-9][0-9]')):
    name = next(Path(line).stem for line in (slot/'files.txt').read_text().splitlines() if 'FX Layout Plugin Scripts/' in line)
    photos[name] = slot/'preview-3x.png'
    full = (slot/'status.md').read_text().splitlines()[0].removeprefix('Accepted ').split(' '+name+' ')[0]
    if len(full)<25: makers[name]=full
for folder,pattern,names in [
    ('studio','{}-1-3x','ShaperBox 3|Presswerk|TDR Limiter 6 GE|AmpliTube 5|Diva|Surge XT|Addictive Drums 2|Echoes|Tekno'),
    ('soundtoys-rest','{}-main-3','Crystallizer|Effect Rack|FilterFreak1|FilterFreak2|PanMan|PhaseMistress|PrimalTap|SuperPlate|Tremolator'),
    ('soundtoys-five','{}-review','Sie-Q|Radiator|Little PrimalTap|EchoBoy Jr|SpaceBlender')]:
    for i,name in enumerate(names.split('|')):
        photos[name]=ui/folder/(pattern.format(i)+'.png')
        if folder.startswith('soundtoys'):makers[name]='Soundtoys'
for name in ['GW PianoCentric','Shade','Smack Attack','SubLabXL','smartEQ4']:
    photos[name]=ui/'compact-panels'/(name.replace('GW ','').replace(' ','')+'-3x.png')
for name,file in [('Nexus','nexus/review-3x'),('Omnisphere','omnisphere/Amp-review-3x'),('Devil-Loc','devil-loc/review')]:
    photos[name]=ui/(file+'.png')
for name in ['Little Plate','Little MicroShift','Little Radiator','MicroShift']:
    photos[name]=res/'Soundtoys layout draft'/(name+(' C++ preview' if name=='Little Plate' else ' wood')+'.png')
    makers[name]='Soundtoys'
images={name:path for path,name in re.findall(r'src="(/fx-devices/img/effects/each/[^"]+)"[^>]+alt="([^"]+)"',Path('fxd-effects/index.html').read_text())}
live={'Pro Q 4':'proq4','Pro C 3':'proc3','Pro R 2':'pror2','Pro L 2':'prol2','Wave Shifter':'wave-shifter','FXD Kaleido Chorus':'fxd-kaleido'}
for name,slug in live.items():
    images[name]='/fx-devices/img/'+('kaleido' if slug=='fxd-kaleido' else slug)+'.webp'
for name in ['Serum 2','Current','Rift']:
    images[name]='/fx-devices/img/wf-'+name.lower().replace(' ','')+'-fxd.webp'
live.update({'Clash Finder':'fxd-clash-finder','Love2':'love2','VELA':'vela'})
for fx in ['Step Engine','Note Generator','Note Echo','Note Shaper','Audio To Notes']:
    live['FXD '+fx]='midi-'+fx.lower().replace(' ','-')
for fx in ['Comp','EQ','Delay','Verbate','Synth']:
    live['Rea'+fx]='rea-'+fx.lower()
for block in (src/'FX Layout Idents.ini').read_text().split('\n[')[1:]:
    name=block.split(']')[0]
    match=re.search(r'^; .*\(([^()]+)\)\s*$',block,re.M)
    if match: makers.setdefault(name,match[1])
for maker,plugins in {
    'Waves':'API-550A|API-550B|API-560|Abbey Road Vinyl|C1 comp|C4|CLA-3A|Center|Clarity Vx DeReverb Pro|Doubler2|EKramer VC|GW PianoCentric|IMPusher|L1|L2|L3 UltraMaximizer|MV2|MaxxBass|PuigChild 670|PuigTec MEQ5|RBass|RChannel|RComp|RDeEsser|REQ 6|RVerb|RVox|Renaissance Axx|S1 Imager|SSL E-Channel|SSL G-Channel|SSLEQ|Smack Attack|Torque|Vitamin|Vocal Rider|dbx 160',
    'Arturia':'Pigments|Pure LoFi','Soundtoys':'Decapitator|Devil-Loc|EchoBoy|Little AlterBoy',
    'Dawesome':'Love|Love2','u-he':'Diva|Presswerk','Spectrasonics':'Omnisphere','Minimal Audio':'Current Side Tabs',
    'Universal Audio':'Century Tube Channel Strip|Galaxy Tape Echo|Hemisphere|Oxide Tape','XLN Audio':'Addictive Drums 2',
    'Cableguys':'ShaperBox 3','Baby Audio':'Tekno','Softube':'Echoes','Kilohearts':'Phase Plant',
    'Native Instruments':'Noire','Tokyo Dawn Labs':'TDR Nova|TDR Limiter 6 GE|TDR VOS SlickEQ',
    'Neural DSP':'Archetype John Mayer X','Vengeance Sound':'VPS Avenger','IK Multimedia':'AmpliTube 5',
    'reFX':'Nexus','UVI':'Shade','sonible':'smartEQ4','oeksound':'soothe2','Plugin Alliance':'bx_aura|bx_pulsar|SPL De-Esser Dual-Band',
    'Three-Body Technology':'TBTECH Kirchhoff-EQ|SpecCraft','TAL':'TAL-Reverb-4','Future Audio Workshop':'SubLabXL',
    'Surge Synth Team':'Surge XT','Plugin Alliance / Three-Body Technology':'Trinity Shaper'
}.items():
    for plugin in plugins.split('|'):makers[plugin]=maker
def norm(s):return re.sub('[^a-z0-9]','',s.lower())
def put(path,obj):
    path.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n')
def controls(file):
    text=file.read_text(errors='replace')
    out=[]
    for row in re.split(r'-+Prm \d+-+',text)[1:]:
        d=dict(re.findall(r'^\d+\. ([^=\n]+?) = ([^\n]*)',row,re.M))
        try:
            out.append([d['Name'][:36],round(float(d.get('Pos X') or 0)),round(float(d.get('Pos Y') or 0)),d.get('Type','Knob')])
        except (KeyError,ValueError):pass
    for row in text.split('[PARAM]')[1:]:
        d=dict(re.findall(r'^(\w+)=(.*)',row,re.M))
        x,y=map(int,d.get('position','0,0').split(','))
        out.append([d['name'],x,y,d.get('type','Knob')])
    # Preserve the visual reading order in compact maps, grouping nearby controls into rows.
    return sorted(out,key=lambda c:(round(c[2]/32),c[1]))
# Views that depend on a host instrument or a variable number of bands.
maps={'ReaDelay':'Length|Feedback|Lowpass|Highpass|Pan|Volume','ReaPitch':'Shift|Semitones|Cents|Formant|Wet|Dry',
      'ReaEQ':'Frequency|Gain|Bandwidth','ReaXcomp':'Threshold|Ratio|Knee|Attack|Release|Gain','ReaDrum Machine':'Kick|Snare|Hi-hat|Tom|Ride|Crash',
      'Saturn 2':'Drive|Dynamics|Tone|Feedback|Mix|Level',
      'FXD Loci':'Room size|Walls|Level|Engine',
      'FXD Murmur':'Pitch|Filter|Envelope|Output','FXD Luthier':'Source|Exciter|Resonator|Output',
      'Noire':'Tonal Shift|Particles Mix|Pianist Volume','BEAM':'Global|Paths|LFO'}

# Use the same verified FXD captures as the incremental gallery updater.
for manifest in sorted(res.glob('FXD Layouts */progress.json')):
    if not isinstance(json.loads(manifest.read_text()), list):
        continue
    for name, maker, capture in accepted(manifest.parent):
        makers[name], photos[name] = maker, capture

catalog=[]
used=set()
def add(name,maker,kind,ops=None,points=None):
    slug=hashlib.sha1((kind+name).encode()).hexdigest()[:12]
    entry={'name':name,'maker':maker,'kind':kind,'id':slug}
    if name in live:entry['demo']=live[name]
    if name in photos:
        source=photos[name]
        if not source.exists():raise FileNotFoundError(source)
        subprocess.run(['cwebp','-quiet','-q','88','-resize','0','432',str(source),'-o',str(dest/(slug+'.webp'))],check=True)
        entry['image']='/fx-devices/gallery/'+slug+'.webp'
    elif name in images:entry['image']=images[name]
    elif name in maps or points is not None:
        entry['map']=True
        if not points:points=[[label,0,0,'Knob'] for label in maps[name].split('|')]
        put(dest/(slug+'.json'),{'controls':points})
    else:
        assert ops and len(ops)>6,name
        if re.search(r'Another build|update it \(Native|/Users/|No controls in this device|match this layout',str(ops)):
            raise ValueError('Check simulated parameters for '+name)
        width=max([100]+[a[3]-120 for a in ops if a[0] in ('RectFilled','PushClipRect','RectFilledMultiColor') and 70<=a[2]<=105 and a[1]<=130 and a[4]>=278])
        if width<=100:
            width=max([180]+[a[3]-120 for a in ops if a[0] in ('RectFilled','Line','Rect')])
        put(dest/(slug+'.json'),{'width':min(2100,round(width)),'ops':ops})
    catalog.append(entry)
    used.add(norm(name))
for f in sorted((src/'FX Layout Plugin Scripts').rglob('*.lua')):
    n=f.stem
    if n=='Container':continue
    m=makers.get(n,'')
    m={'Minimal':'Minimal Audio','Universal Audio, Inc.':'Universal Audio','BABY Audio':'Baby Audio'}.get(m,m)
    if n.startswith('OneKnob '):m='Waves'
    if n.startswith('UAD'):m='Universal Audio'
    if n.startswith('FXD ') or n in ['Clash Finder','Amplitude Splitter']:m='FX Devices'
    elif n.startswith('kHs '):m='Kilohearts'
    elif n.startswith('Valhalla'):m='Valhalla DSP'
    elif n.startswith('RX 11'):m='iZotope'
    elif n.startswith('BLEASS'):m='BLEASS'
    elif n.startswith('Rea'):m='Cockos'
    elif n.startswith('Pro '):m='FabFilter'
    elif 'MeldaProduction' in f.read_text(errors='replace')[:900]:m='MeldaProduction'
    p=draw/(n+'.json')
    add(n,m,'FX Devices' if m=='FX Devices' else 'Plugin',json.loads(p.read_text()) if p.exists() else [])
for n in re.findall(r'^    "(.+)",', (src/'Functions/Factory Layouts List.lua').read_text(),re.M):
    name=re.sub(r' \([^()]*\)$','',n)
    if norm(name) in used or name in ['FabFilter Pro-L 2','Unfiltered Audio lo-fi-af']:continue
    add(name,n[len(name):].strip(' ()') or makers.get(name,''),'Editor',points=controls(src/'FX Layouts'/(n+'.ini')))
add_dates(catalog, dest/'index.json', repo)
put(dest/'index.json',catalog)
print(len(catalog),'layouts',sum('image' in e for e in catalog),'images',sum('map' in e for e in catalog),'maps')
