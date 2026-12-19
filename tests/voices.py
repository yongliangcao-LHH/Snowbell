"""Check the complete offline voice library with the standard library."""
from array import array
import collections
import hashlib
import math
from pathlib import Path
import runpy
import wave

root=Path(__file__).resolve().parents[1]
script=runpy.run_path(str(root/'tools/render_voice.py'))
roles=collections.Counter()
levels=[]
lengths=[]
spoken=collections.defaultdict(set)
files=list(script['clips']())
assert {p.name for p in (root/'voice').glob('*.wav')}=={name for name,_,_ in files}
for filename,role,text in files:
    with wave.open(str(root/'voice'/filename),'rb') as f:
        assert (f.getnchannels(),f.getsampwidth(),f.getframerate())==(1,2,24000),filename
        frames=f.getnframes()
        seconds=frames/24000
        assert .12<seconds<12,(filename,seconds)
        raw=f.readframes(frames)
        assert len(raw)==2*frames
        samples=array('h',raw)
        peak=max(max(samples),-min(samples))
        rms=math.sqrt(sum(n*n for n in samples)/frames)/32768
        assert peak<30500 and .02<rms<.145,(filename,peak,rms)
        levels.append(round(20*math.log10(rms),2))
        lengths.append(seconds)
        roles[role]+=1
        spoken[text].add(hashlib.sha256(raw).digest())
shared=[w for name,role,w in files if name.startswith('ana-common-')]
assert all(len(spoken[w])==5 for w in shared)
print(len(files),'clips,',len(shared),'shared cues in five voices,',roles)
print('Seconds',round(sum(lengths),1),'RMS dBFS',min(levels),max(levels))
