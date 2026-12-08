import subprocess,sys,json,numpy as np
src=sys.argv[1]
# crop title band + badge: y 28..62, x 120..610 at 640x360
cmd=["ffmpeg","-v","error","-i",src,"-vf","fps=1,crop=490:34:120:28","-f","rawvideo","-pix_fmt","rgb24","-"]
raw=subprocess.run(cmd,capture_output=True,check=True).stdout
fr=np.frombuffer(raw,np.uint8).reshape(-1,34,490,3).astype(np.int16)
dark=(fr.mean(axis=3)<90)   # text/outline mask
title=dark[:,8:24,30:390]    # title text region within crop
badge=fr[:,:,420:480]
segs=[];cur=None
for i in range(len(fr)):
    has=title[i].mean()>0.01 and abs(int(fr[i,2,5,0])-254)<20  # dark text + yellow bg
    sig=title[i]
    if not has:
        key=None
    else:
        key=sig
    if cur is None or (key is None)!=(cur['key'] is None) or (key is not None and (key^cur['key']).mean()>0.04):
        if cur: segs.append(dict(start=cur['start'],end=i-1,has=cur['key'] is not None,badge=cur['badge']))
        cur=dict(start=i,key=key,badge='#%02X%02X%02X'%tuple(int(v) for v in np.median(badge[i,10:24,22:38].reshape(-1,3),axis=0)))
segs.append(dict(start=cur['start'],end=len(fr)-1,has=cur['key'] is not None,badge=cur['badge']))
json.dump(segs,open('chapters_raw.json','w'))
for s in segs:
    if s['end']-s['start']>=3: print(s)
print(len(segs))
