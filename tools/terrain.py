"""Convert Mapzen Terrarium z11 elevation samples around Manali into a 16-bit metre grid."""
from PIL import Image
import numpy as np
import sys
from pathlib import Path
def tile(x, y):
    rgb=np.array(Image.open(Path(sys.argv[1])/f'{x}-{y}.png'),dtype=float)
    return rgb[:,:,0]*256+rgb[:,:,1]+rgb[:,:,2]/256-32768
data=np.block([[tile(x,y) for x in range(1462,1465)] for y in range(829,832)])
data.round().astype('<u2').tofile('forest/manali.dem')
if __name__=='__main__':
 print(data.shape,data.min(),data.max(),data[273,288])
 for angle in range(0,360,10):
    t=np.arange(1,242)
    a=np.radians(angle)
    h=data[(273-t*np.cos(a)).astype(int),(288+t*np.sin(a)).astype(int)]
    k=np.argmax((h-2100)/(t*65+1800))
    print(angle,round(h[k]),k,round((h[k]-2100)/(t[k]*65+1800),2))
