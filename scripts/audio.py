"""Build the audio sprite from Calinou/kenney-interface-sounds, passing its checkout as argv[1]."""
import json, pathlib, wave, sys, subprocess, array
source=pathlib.Path(sys.argv[1])/'addons/kenney_interface_sounds'
names=[f'{kind}_{i:03}' for kind,n in [('click',5),('select',6),('toggle',4),('tick',2),('pluck',2),('drop',3),('glass',4)] for i in range(1,n+1)]
names+=['error_001','minimize_002','confirmation_001','confirmation_002','confirmation_003','maximize_002']
# Keep the key-down transient consistent and the release short for fast typing.
# The 26 original cues supply different textures over the same switch sound.
def read_sample(name):
    raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(source/(name+'.wav')),'-ar',str(rate),'-ac','1','-f','s16le','-'])
    return array.array('h',raw)

def keycap(samples, switch):
    max_amp=max(map(abs,samples))
    onset=next(i for i,x in enumerate(samples) if abs(x) > .07*max_amp)
    accent=samples[max(0,onset-5):]
    gain=.32*max(map(abs,switch))/max_amp
    length=round(.088*rate)
    return [((switch[i] if i<len(switch) else 0) +
            gain*(accent[i] if i<len(accent) else 0)) *
            min(1, (1-i/length)*1.45)**2 for i in range(length)]

index={}
rate=24000
with wave.open('assets/interface.wav','wb') as out:
    out.setparams((1,2,rate,0,'NONE','not compressed'))
    switch=read_sample('click_004')
    for name in names:
        samples=read_sample(name)
        if name in names[:26]:
            samples=keycap(samples, switch)
        norm=min(20000/max(map(abs,samples)),2700/(sum(x*x for x in samples)/len(samples))**.5)
        index[name]=[out.getnframes(),len(samples)]
        out.writeframes(array.array('h',(round(x*norm) for x in samples)).tobytes()+bytes(480))
pathlib.Path('sprite.js').write_text('// Offsets and lengths in 24 kHz frames. See scripts/audio.py.\nexport const sprite = '+json.dumps(index, indent=2)+';\n')
