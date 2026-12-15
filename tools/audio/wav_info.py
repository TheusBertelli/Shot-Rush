"""Read RIFF chunks without relying on wave (which rejects IEEE float)."""
import struct

def wav_info(data):
    if len(data)<44 or data[:4]!=b'RIFF' or data[8:12]!=b'WAVE' or struct.unpack_from('<I',data,4)[0]+8!=len(data):raise ValueError('RIFF invalido')
    p=12;fmt=None;payload=None;fact=None
    while p+8<=len(data):
        tag=data[p:p+4];n=struct.unpack_from('<I',data,p+4)[0];p+=8
        if p+n>len(data):raise ValueError('Chunk truncado')
        if tag==b'fmt ' and n>=16:fmt=struct.unpack_from('<HHIIHH',data,p)
        if tag==b'data':payload=memoryview(data)[p:p+n]
        if tag==b'fact' and n>=4:fact=struct.unpack_from('<I',data,p)[0]
        p+=n+(n&1)
    if fmt is None or payload is None:raise ValueError('WAV incompleto')
    code,ch,sr,rate,align,bits=fmt
    if code not in (1,3) or ch not in (1,2) or not 8000<=sr<=192000 or bits not in ((32,) if code==3 else (8,16,24,32)) or align!=ch*bits//8 or rate!=sr*align or not len(payload) or len(payload)%align:raise ValueError('Formato WAV invalido')
    frames=len(payload)//align
    if fact is not None and fact!=frames:raise ValueError('fact invalido')
    return code,ch,sr,bits,frames,payload
