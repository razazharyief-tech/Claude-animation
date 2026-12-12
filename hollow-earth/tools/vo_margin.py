import numpy as np, soundfile as sf, sys
mix,sr=sf.read('audio/real_mix.wav'); vo,_=sf.read('audio/vo.wav')
if vo.ndim>1: vo=vo.mean(1)
vo=vo[:len(mix)]; vo=vo/np.abs(vo).max()*10**(-1/20)
rest=mix.mean(1)[:len(vo)]-vo   # everything but the voice, after ducking
w=int(0.5*sr); out=[]
for i in range(len(vo)//w):
    a=vo[i*w:(i+1)*w]; b=rest[i*w:(i+1)*w]
    va=20*np.log10(np.sqrt((a**2).mean())+1e-9); vb=20*np.log10(np.sqrt((b**2).mean())+1e-9)
    if va>-40: out.append((i*0.5, round(va-vb,1)))
m=np.array([d for _,d in out]); print('VO margin after duck: median %.1f min %.1f'%(np.median(m), m.min()))
print('worst:', sorted(out,key=lambda x:x[1])[:10])
