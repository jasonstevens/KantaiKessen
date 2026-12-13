"""The water of a sheet whose sea is tinted blue: the tint, with the ink printed in it taken in (`sheet.py`)."""
import numpy as np, cv2
def classify(rgb, hue=(92,118), smin=14, vmin=140, bminusr=8):
    hsv=cv2.cvtColor(rgb,cv2.COLOR_RGB2HSV)
    h,s,v=hsv[...,0].astype(int),hsv[...,1].astype(int),hsv[...,2].astype(int)
    r,g,b=[rgb[...,i].astype(int) for i in range(3)]
    blue=(h>=hue[0])&(h<=hue[1])&(s>=smin)&(v>=vmin)&((b-r)>=bminusr)
    dark=(v<150)|((s<40)&(v<175))
    landcol=(~blue)&(~dark)&(v>=185)   # paper, tints of land
    return blue.astype(np.uint8), dark, landcol
def water_mask(rgb, absorb=3, max_text_area=4000, land_frac=0.35, keep_gap=6, min_basin=1500, min_islet=80, blur=0, **kw):
    """Water = bluish pixels, with ink touching it (soundings, labels, grid, the shore stroke)
    absorbed, small ink-dominated blobs inside it filled. Only water connected to the sea
    (largest component) or basins within keep_gap px of it are kept."""
    if blur: rgb=cv2.medianBlur(rgb,blur)   # a coarse halftone's dots, so the tint reads as one colour
    blue,dark,landcol=classify(rgb,**kw)
    blue=cv2.morphologyEx(blue,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    near=cv2.dilate(blue,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*absorb+1,2*absorb+1)))
    water=blue|(dark.astype(np.uint8)&near)
    n,lab,st,_=cv2.connectedComponentsWithStats((1-water).astype(np.uint8),connectivity=4)
    lc=np.bincount(lab.ravel(),weights=landcol.ravel(),minlength=n)
    area=st[:,cv2.CC_STAT_AREA]
    fill=((area<max_text_area)&(lc/np.maximum(area,1)<land_frac))|(area<min_islet)
    fill[0]=False if water[lab==0].mean()<0.5 else fill[0]
    water=np.where(fill[lab]&(water==0),1,water).astype(np.uint8)
    # keep sea-connected water
    n,lab,st,_=cv2.connectedComponentsWithStats(water,connectivity=8)
    if n<=1: return water
    big=1+np.argmax(st[1:,cv2.CC_STAT_AREA])
    sea=(lab==big).astype(np.uint8)
    near=cv2.dilate(sea,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*keep_gap+1,2*keep_gap+1)))
    hit=np.bincount(lab.ravel(),weights=near.ravel(),minlength=n)>0
    keep=hit&(st[:,cv2.CC_STAT_AREA]>=min_basin); keep[0]=False; keep[big]=True
    return keep[lab].astype(np.uint8)
