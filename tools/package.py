"""Build an offline, single-folder Snowbell release using the Python standard library."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile
import re
import runpy

ROOT = Path(__file__).resolve().parent.parent
VERSION = (ROOT / 'VERSION').read_text(encoding='utf-8').strip()
if not re.fullmatch(r'\d+\.\d+\.\d+', VERSION):
    raise ValueError('Invalid VERSION')
DEST = ROOT.parent / f'Snowbell_v{VERSION}.zip'
LEGACY = {
    'bumble.png', 'lumi-silver.png', 'lumi.png', 'mech.svg', 'nova.png',
    'pilot.svg', 'princess-day.png', 'princess-snow.png', 'princess.svg'
}
STATIC = ['index.html', 'Play Snowbell.exe', 'Snowbell Parent.exe', 'Snowbell Dragon Lab.exe', 'tools/DragonLab.ico', 'VERSION',
          '家长试玩说明.txt', '技能平衡表.md', '参数检测报告.md', 'CHANGELOG.md', 'VOICES.md', 'tools/render_voice.py',
          'tools/Snowbell.ico', 'tools/Parent.ico', 'tools/Launcher.cs', 'tools/SkillBridge.cs',
          'tools/IconArt.cs', 'tools/build-launcher.ps1', 'tools/voice.ps1']
def collect():
    html = (ROOT / 'index.html').read_text(encoding='utf-8')
    if f'name="snowbell-version" content="{VERSION}"' not in html:
        raise ValueError('Update the game version')
    if f'AssemblyInformationalVersion("{VERSION}")' not in (ROOT / 'tools/Launcher.cs').read_text(encoding='utf-8'):
        raise ValueError('Update the launcher version')
    names = set(STATIC)
    clips = runpy.run_path(str(ROOT / 'tools/render_voice.py'))['clips']
    names.update(f'voice/{name}' for name, _, _ in clips())
    names.update(re.findall(r'(?:src|href)="([^"]+)"', html))
    for subdir, pattern in [('art','*.png'), ('art','*.svg'), ('voice','*.wav'), ('music','*.mp3')]:
        names.update(f'{subdir}/{file.name}' for file in (ROOT / subdir).glob(pattern)
                     if file.name not in LEGACY)
    for file in ('mountain.png','court.png','guardians.png','seals.png','spirits.png','sage-poses.png',
                 'throne.png','sage.jpg','gift.png','ritual.mp4','stone.png','altar.png','shrine.png'):
        names.add('art/myth/'+file)
    for role in ('ana','elsa','saber','asuka','lan','dragon','mountain','lingji','wukong'):
        names.add(f'music/{role}.mp3')
    for name in sorted(names):
        path = (ROOT / name).resolve()
        if not path.is_relative_to(ROOT) or not path.is_file() or not path.stat().st_size:
            raise ValueError(f'Check asset {name}')
    return sorted(names)

def main():
    names = collect()
    with ZipFile(DEST, 'x', compression=ZIP_DEFLATED, compresslevel=6) as z:
        for name in names:
            z.write(ROOT / name, 'Snowbell/' + name)
    with ZipFile(DEST) as z:
        for name in names:
            if z.read('Snowbell/' + name) != (ROOT / name).read_bytes():
                raise ValueError(f'Verification failed for {name}')
    print(DEST.name, len(names), 'verified files,', DEST.stat().st_size, 'bytes')

if __name__ == '__main__':
    main()
