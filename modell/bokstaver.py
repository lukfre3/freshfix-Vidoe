import json
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont as iv
from fontTools.varLib.instancer import OverlapMode
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.qu2cuPen import Qu2CuPen
f=TTFont('../one.com/fonts/outfit.woff2');f=iv(f,{'wght':600},overlap=OverlapMode.REMOVE);gs=f.getGlyphSet();cm=f.getBestCmap();out={}
print(f['head'].unitsPerEm)
for c in set('FreshFix'):
    p=DecomposingRecordingPen(gs);gs[cm[ord(c)]].draw(p);cs=[];cur=None
    from fontTools.pens.basePen import decomposeQuadraticSegment as dq
    for op,a in p.value:
        if op=='moveTo':cur=['M',*a[0]];pt=a[0]
        elif op=='lineTo':cur+=['L',*a[0]]
        elif op=='qCurveTo':
            if a[-1] is None: raise SystemExit('x')
            for q in dq(a):cur+=['Q',*q[0],*q[1]]
        elif op=='curveTo':cur+=['C',*a[0],*a[1],*a[2]]
        elif op in('closePath','endPath'):cs.append(cur)
    out[c]={'w':gs[cm[ord(c)]].width,'k':cs}
    print(c,out[c]['w'],len(cs),[k[1:3] for k in cs])
json.dump(out,open('bokstaver.json','w'),separators=(',',':'))
