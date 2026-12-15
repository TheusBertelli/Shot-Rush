"""Offline DSP primitives; NumPy/SciPy are production tools only."""
import hashlib, wave
import numpy as np
from scipy import signal
SR=48000; EXPORT_SR=44100; TAU=2*np.pi
def rng_for(name): return np.random.default_rng(int.from_bytes(hashlib.sha256(name.encode()).digest()[:8],'little'))
def time(d): return np.arange(round(d*SR),dtype=np.float64)/SR
def noise(r,n,lo,hi):
    return signal.sosfilt(signal.butter(2,[lo,min(hi,23000)],fs=SR,btype='bandpass',output='sos'),r.standard_normal(n))
def env(t,a,d): return (1-np.exp(-t/max(a,1/SR)))*np.exp(-t/d)
def sweep(r,t,lo,h0,h1,d):
    # Dynamic low-pass biquad with continuous delay state; HP is fixed. Update
    # cutoff at 128-sample control rate during transient, then hold the tail.
    x=signal.sosfilt(signal.butter(2,lo,fs=SR,btype='highpass',output='sos'),r.standard_normal(len(t)))
    y=np.empty_like(x);zi=np.zeros((1,2));end=min(len(x),round(7*d*SR));p=0
    while p<len(x):
        q=min(len(x),p+128) if p<end else len(x)
        cutoff=h1+(h0-h1)*np.exp(-p/(SR*d));sos=signal.butter(2,cutoff,fs=SR,output='sos')
        y[p:q],zi=signal.sosfilt(sos,x[p:q],zi=zi);p=q
    return y

def modes(t,freqs,decays,r):
    return sum(np.sin(TAU*f*t+r.uniform(-.25,.25))*np.exp(-t/d)/(1+i*.48) for i,(f,d) in enumerate(zip(freqs,decays)))
def chirp(t,a,b,d): return np.sin(TAU*(b*t+(a-b)*d*(1-np.exp(-t/d))))
def stereo(n): return np.zeros((n,2),np.float64)
def add(dst,x,at=0,pan=0):
    i=round(at*SR); end=min(len(dst),i+len(x)); n=end-i
    if n<=0:return
    p=np.clip(pan,-.9,.9); dst[i:end,0]+=x[:n]*np.sqrt(1-p); dst[i:end,1]+=x[:n]*np.sqrt(1+p)
def room_ir(r,duration=.55):
    t=time(duration);ir=stereo(len(t))
    for c in range(2):
        for ms,g in [(11,.22),(19,-.15),(31,.17),(47,.12),(73,-.09),(109,.07),(157,.04)]:
            i=round((ms+r.uniform(-3,3)+c*2)*SR/1000)
            if 0<i<len(t):ir[i,c]+=g
        ir[:,c]+=noise(r,len(t),120,6400)*np.exp(-t/(duration*.22))*.014*(1-np.exp(-t/.018))
    return ir
def room(x,r,wet=.20,tail=.55,cyclic=False):
    ir=room_ir(r,tail);mono=x.mean(axis=1);y=x.copy()
    for c in range(2):
        q=signal.fftconvolve(mono,ir[:,c]);y[:,c]+=wet*q[:len(x)]
        if cyclic:y[:len(q)-len(x),c]+=wet*q[len(x):]
    return y
def master(x,peak=.70,drive=1.0,loop=False,rms_limit=.16,harsh_db=-4.0):
    x=np.asarray(x,dtype=np.float64);x=x-x.mean(axis=0)
    pad=min(len(x),SR//4) if loop else 0
    if pad:x=np.concatenate((x[-pad:],x),axis=0)
    x=signal.sosfilt(signal.butter(2,23,fs=SR,btype='highpass',output='sos'),x,axis=0)
    # Broad RBJ peaking EQ around 3.9 kHz, Q=.72.
    a=10**(harsh_db/40);w=TAU*3900/SR;alpha=np.sin(w)/(2*.72);c=np.cos(w)
    x=signal.lfilter([1+alpha*a,-2*c,1-alpha*a],[1+alpha/a,-2*c,1-alpha/a],x,axis=0)
    x=signal.sosfilt(signal.butter(2,12000,fs=SR,output='sos'),x,axis=0)
    if pad:x=x[pad:]
    x/=max(1e-12,np.max(np.abs(x)));x=x-(.01*min(1,max(0,drive-1)))*x**3
    if not loop:
        n=min(len(x)//4,round(.045*SR));x[-n:]*=np.linspace(1,0,n)[:,None];x[:12]*=np.linspace(0,1,12)[:,None]
    x=signal.resample_poly(x,147,160,axis=0,padtype='wrap' if loop else 'constant')
    if not np.isfinite(x).all():raise ValueError('Non-finite master')
    x*=min(peak/max(1e-12,np.max(np.abs(x))),rms_limit/max(1e-12,np.sqrt(np.mean(x*x))))
    return x

def write_pcm(path,x,peak):
    # TPDF dither, +/-1 LSB; reject headroom violations, never clip.
    r=rng_for(path.name+'-dither');limit=int(np.floor(peak*32768))
    pcm=np.rint(x*32768+r.random(x.shape)-r.random(x.shape)).astype(np.int32)
    if np.max(np.abs(pcm))>limit:raise ValueError(f'Master exceeded headroom: {path.name}')
    pcm=pcm.astype('<i2')
    with wave.open(str(path),'wb') as w:
        w.setnchannels(2);w.setsampwidth(2);w.setframerate(EXPORT_SR);w.writeframes(pcm.tobytes())
    return pcm.astype(np.float64)/32768


def dry_footstep(material, variant):
    """A short, centered sole contact with a single surface texture; no baked room."""
    r=rng_for(f'ag-step-{material}-{variant}-dry');t=time(r.uniform(.145,.185));n=len(t)
    lo,hi,weight,texture_decay={
        'stone':(180,2900,.50,.025),'metal':(280,3400,.43,.020),
        'wood':(125,2200,.50,.028),'sand':(100,1600,.78,.036),
        'snow':(220,3100,.72,.033)}[material]
    foot=.96 if variant%2 else 1.04
    sole=(noise(r,n,48,420)*.85+chirp(t,125*foot,67,.018)*.21)*env(t,.004,.028)
    grain=noise(r,n,lo,hi)*env(t,.008,texture_decay)*weight
    # One quieter toe/sole friction contact, not a second footstep.
    q=time(.065);x=stereo(n);add(x,sole+grain);add(x,noise(r,len(q),lo,hi)*env(q,.009,.018)*weight*.24,.036)
    if material=='metal':add(x,modes(t,[380*foot,770*foot],[.013,.009],r)*env(t,.003,.018)*.06)
    if material=='wood':add(x,modes(t,[155*foot,290*foot],[.022,.014],r)*env(t,.004,.025)*.09)
    return x
