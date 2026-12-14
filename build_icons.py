"""Generate provisional app icons using only Python's standard library."""
import struct,zlib,math
from pathlib import Path

def chunk(tag,data):
    return struct.pack(">I",len(data))+tag+data+struct.pack(">I",zlib.crc32(tag+data)&0xffffffff)

def icon(n):
    rows=[]
    for j in range(n):
        row=bytearray([0])
        for i in range(n):
            x=(i+.5)/n*512
            y=(j+.5)/n*512
            color=(32,87,128)
            u=abs(x-256)
            a=((u-105)/100)**2+((y-190+(u-105)*.32)/80)**2
            b=((u-66)/72)**2+((y-310-(u-66)*.40)/65)**2
            if min(a,b)<=1:
                color=(243,164,81) if min(a,b)<.80 else (24,45,62)
                if abs(y-(255-u*.65))<5 or abs(y-(255+u*.75))<5:
                    color=(24,45,62)
            if u<9 and 185<y<335:color=(24,45,62)
            if 155<y<200 and abs(u-(200-y)*.68)<4:color=(24,45,62)
            row.extend(color)
        rows.append(row)
    head=struct.pack(">IIBBBBB",n,n,8,2,0,0,0)
    out=b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",head)+chunk(b"IDAT",zlib.compress(b"".join(rows),9))+chunk(b"IEND",b"")
    Path(f"public/icon-{n}.png").write_bytes(out)
for n in (192,512):icon(n)
