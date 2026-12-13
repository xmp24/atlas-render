import json, sys, numpy as np, rasterio, fiona
from rasterio.features import rasterize
from rasterio.windows import Window
pop, shp = sys.argv[1], sys.argv[2]
feats=[]; codes=[]
with fiona.open(shp) as src:
    for f in src:
        p=f['properties']; c=p.get('ISO_A2_EH') or p.get('ISO_A2')
        if not c or c=='-99': c=(p.get('ADM0_A3') or 'X')[:3]
        codes.append((c,p.get('NAME_ES') or p.get('NAME'))); feats.append(f['geometry'])
res={}
with rasterio.open(pop) as r:
    W,H=r.width,r.height; T=r.transform; nod=r.nodata
    print(W,H,T,nod,flush=True)
    acc=np.zeros((len(feats)+1,5))  # land, zero, <1/km2 cells, pop, cells<5
    B=600
    for y0 in range(0,H,B):
        h=min(B,H-y0); win=Window(0,y0,W,h)
        a=r.read(1,window=win).astype(np.float32)
        if nod is not None: a[a==nod]=0
        a[a<0]=0
        wt=rasterio.windows.transform(win,T)
        ids=rasterize(((g,i+1) for i,g in enumerate(feats)),out_shape=(h,W),transform=wt,fill=0,dtype='int32',all_touched=False)
        lat=T.f+T.e*(y0+np.arange(h)+0.5)
        cell=(111.32*abs(T.e))*(111.32*abs(T.a))*np.cos(np.radians(lat))  # km2 per cell for each row
        ca=np.broadcast_to(cell[:,None],(h,W))
        m=ids>0
        if not m.any(): continue
        I=ids[m]; A=ca[m]; P=a[m]; n=len(feats)+1
        acc[:,0]+=np.bincount(I,A,n); acc[:,1]+=np.bincount(I,A*(P==0),n)
        dens=P/A
        acc[:,2]+=np.bincount(I,A*(dens<1),n); acc[:,3]+=np.bincount(I,P,n); acc[:,4]+=np.bincount(I,A*(dens<5),n)
        print(y0,flush=True)
for i,(c,nm) in enumerate(codes):
    v=acc[i+1]
    if v[0]<=0: continue
    d=res.setdefault(c,{'name':nm,'land':0,'zero':0,'lt1':0,'pop':0,'lt5':0})
    for k,j in (('land',0),('zero',1),('lt1',2),('pop',3),('lt5',4)): d[k]+=float(v[j])
tot=acc[1:].sum(0)
res['_WORLD']={'land':tot[0],'zero':tot[1],'lt1':tot[2],'pop':tot[3],'lt5':tot[4]}
json.dump(res,open('empty_land.json','w'),ensure_ascii=False,indent=0)
print(res['_WORLD'])
