"""Original UI, match and confirmation cues for the offline PCM16 bank."""
from audio_dsp import *
import numpy as np

def cues(save):
    def make(name,d):
        r=rng_for('ag-'+name);t=time(d);return r,t,stereo(len(t))
    def contact(x,r,t,weight=1,bright=1):
        y=chirp(t,125,42,.018)*env(t,.0003,.048)*.8*weight
        y+=noise(r,len(t),800,min(10000,6200*bright))*env(t,.0002,.009)*.48
        y+=modes(t,[830*bright,2170*bright,4300*bright],[.023,.013,.006],r)*env(t,.0003,.045)*.28
        add(x,y)
    def note(x,r,f,at,d,amp,pan=0):
        t=time(d);e=env(t,.004,d*.24)
        y=(np.sin(TAU*f*t+.09*np.sin(TAU*2*f*t))+.24*np.sin(TAU*2*f*t)+.08*np.sin(TAU*3*f*t))*e
        add(x,y*amp,at,pan)
    for name,head,d in [('confirm-kill',False,.46),('confirm-kill-head',True,.57),('confirm-head',True,.24)]:
        r,t,x=make(name,d);contact(x,r,t,weight=1.3 if 'kill' in name else .38,bright=1.45 if head else 1)
        if head:
            for j in range(5):
                q=time(.04);add(x,noise(r,len(q),2400,8500)*env(q,.0003,.009)*(.12+.02*j),.008+j*.009,(-1)**j*.52)
        note(x,r,880 if head else 590,.024,.19,.35,-.12)
        if 'kill' in name:note(x,r,1320 if head else 885,.075,.30,.30,.14)
        save('ag-'+name,x,.86 if 'kill' in name else .65,1.1,.045,.24)
    for idx,name in enumerate(['count-three','count-two','count-one','count-go']):
        r,t,x=make(name,[.20,.22,.25,.73][idx]);contact(x,r,t,weight=.48 if idx<3 else 1.4,bright=.9+idx*.12)
        note(x,r,[370,440,554,659][idx],.016,.16 if idx<3 else .42,.45)
        if idx==3:
            note(x,r,988,.085,.40,.32,.30);note(x,r,1318,.14,.40,.24,-.30)
        save('ag-'+name,x,.78 if idx<3 else .94,1.05,.08,.32)
    for name,notes,d in [('result-win',[48,55,60,64,67,72],3.2),('result-loss',[48,43,39,36],3.05),('result-tie',[45,52,57,52],2.65)]:
        r,t,x=make(name,d);contact(x,r,t,weight=1.4 if name=='result-win' else .9,bright=1.0 if name=='result-win' else .65)
        add(x,chirp(t,85,34,.10)*env(t,.001,.24)*.75)
        for j,m in enumerate(notes):
            f=440*2**((m-69)/12);note(x,r,f,.12+j*.145,1.25,.36,(-1)**j*.32);note(x,r,2*f,.15+j*.145,.84,.13,(-1)**(j+1)*.45)
        save('ag-'+name,x,.9,1.2,.20,.85)
    specs={'hover':(.085,1050,.13),'click':(.125,720,.38),'tab':(.18,610,.42),'open':(.19,495,.35),'select':(.14,850,.42),'cancel':(.16,350,.34),'equip':(.24,420,.63),'remove':(.21,310,.45),'deny':(.27,190,.39),'chat':(.30,790,.27),'test':(.19,660,.42)}
    for name,(d,f,w) in specs.items():
        r,t,x=make('ui-'+name,d);contact(x,r,t,weight=w,bright=.65)
        note(x,r,f,.009,min(d*.75,.16),.19 if name=='hover' else .33)
        if name in ('chat','equip','tab','deny'):note(x,r,f*(.79 if name=='deny' else 1.5),.065,min(.15,d-.065),.23,.25)
        save('ag-ui-'+name,x,.32 if name=='hover' else .60,1.05,0)
