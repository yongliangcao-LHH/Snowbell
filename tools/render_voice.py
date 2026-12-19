"""Render English clips locally with kokoro-onnx 0.6.1 and the v1.0 weights.
Usage: python tools/render_voice.py MODEL_DIRECTORY [--only-missing]
Files and attribution are listed in VOICES.md. The game needs only the WAVs.
"""
import argparse
import json
import os
from pathlib import Path
import re
import wave

ROOT = Path(__file__).resolve().parents[1]
CAST = {
    'elsa': ('af_heart','en-us',.92),
    'asuka': ('af_bella','en-us',1.01),
    'ana': ('af_sarah','en-us',.95),
    'saber': ('bf_emma','en-gb',.92),
    'lan': ('bf_isabella','en-gb',.97),
}

def clips():
    script = (ROOT / 'audio.js').read_text(encoding='utf8')
    lines = json.loads(re.search(r'const lines = (\{.*?\});',script,re.S)[1])
    personal = set(re.findall(r"""shared.delete\(key\(["'](.+?)["']\)\);""",script))
    for role,words in lines.items():
        for i,text in enumerate(words,1):
            name = 'nova' if role=='asuka' else role
            yield f'{name}-{i:02d}.wav', ('elsa' if role=='princess' else role),text
            if role=='princess' and text not in personal:
                for speaker in CAST:
                    if speaker!='elsa':
                        yield f'{speaker}-common-{i:02d}.wav',speaker,text

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('model',type=Path)
    ap.add_argument('--only-missing',action='store_true')
    args=ap.parse_args()
    os.environ.setdefault('OMP_NUM_THREADS','3')
    from kokoro_onnx import Kokoro
    import numpy as np
    engine=Kokoro(str(args.model/'kokoro-v1.0.int8.onnx'),str(args.model/'voices-v1.0.bin'))
    dest=ROOT/'voice'
    dest.mkdir(exist_ok=True)
    total=0
    for filename,hero,words in clips():
        if args.only_missing and (dest/filename).is_file():continue
        voice,lang,speed=CAST[hero]
        # Dialogue uses short pronunciation hints for character names.
        line=words.replace('Asuka','Ah-ska').replace("I'm Lan.","I'm Lahn.").replace("I'm Ana.","I'm Ahna.")
        audio,rate=engine.create(line,voice=voice,lang=lang,speed=speed)
        if not np.isfinite(audio).all():raise ValueError(filename)
        on=np.flatnonzero(np.abs(audio)>.005)
        if not on.size:raise ValueError('empty '+filename)
        clip=audio[max(0,on[0]-rate//20):on[-1]+rate//8].copy()
        clip*=min(.13/max(.001,float(np.mean(clip**2))**.5),.92/np.max(np.abs(clip)))
        clip[:120]*=np.linspace(0,1,120)
        clip[-240:]*=np.linspace(1,0,240)
        with wave.open(str(dest/filename),'wb') as wav:
            wav.setparams((1,2,rate,0,'NONE','not compressed'))
            wav.writeframes((clip*32767).astype('<i2').tobytes())
        total+=1
        if total%100==0:print(total,filename,flush=True)
    print('Rendered',total,'clips')

if __name__=='__main__':main()
