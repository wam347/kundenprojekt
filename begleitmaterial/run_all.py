import sys
from specs import SPECS
from build import build_ab, build_ppt
for sp in SPECS:
    assert len(sp['zuordnung']) == len(sp['wort1']) == 10, sp['head']
    assert len(sp['wf']) == len(sp['wort2']) == 6, sp['head']
    k = sp['kap']; nr = sp['head'][0].split()[-1]
    print('==', sp['head'])
    build_ab(sp, '/tmp/ref/ab27.pptx', f'out/{k} AB Kundenprojekt Episode {nr} 2026_12_05.pptx')
    build_ppt(sp, '/tmp/ref/ppt27.pptx', f'out/{k} PPT Kundenprojekt Episode {nr} 2026_12_05.pptx')
