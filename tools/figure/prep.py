import numpy as np,json,base64
V=[];F=[];g=None
for l in open('base.obj'):
    if l.startswith('v '):V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '):g=l.split()[1]
    elif l.startswith('f ') and g=='body':F.append([int(x.split('/')[0])-1 for x in l.split()[1:5]])
V=np.array(V);NV=len(V)
Q=np.array([f if len(f)==4 else f+[f[2]] for f in F]);nb=Q.max()+1;print(NV,nb,len(Q),sum(len(f)==3 for f in F))
def T(name):
    d=np.zeros((NV,3))
    for l in open('t/'+name+'.target'):
        if l[0]=='#' or not l.strip():continue
        a=l.split();d[int(a[0])]=[float(x) for x in a[1:4]]
    return d
P={}
for s in('male','female'):
    eth=(T(f'caucasian-{s}-young')+T(f'asian-{s}-young')+T(f'african-{s}-young'))/3
    for m in('min','average','max'):
        for w in('min','average','max'):
            P[s[0]+'_'+m+'_'+w]=V+eth+T(f'universal-{s}-young-{m}muscle-{w}weight')+(.55 if s=='male' else .5)*T(f'{s}-young-{m}muscle-{w}weight-idealproportions')
sk=json.load(open('default.mhskel'));W=json.load(open('default_weights.mhw'))['weights']
bones=list(sk['bones']);J=sk['joints']
np.savez('all.npz',Q=Q,**P)
out={'bones':[{'n':b,'p':sk['bones'][b]['parent'],'h':sk['bones'][b]['head'],'t':sk['bones'][b]['tail']} for b in bones]}
# catmull-clark operator as sparse rows (idx,weight)
from collections import defaultdict
nQ=len(Q);faces=[f if f[3]!=f[2] else f[:3] for f in Q.tolist()]
E={};ef=defaultdict(list)
for i,f in enumerate(faces):
    for a,b in zip(f,f[1:]+f[:1]):
        k=(min(a,b),max(a,b))
        if k not in E:E[k]=len(E)
        ef[k].append(i)
import scipy.sparse as sp
nE=len(E);N=nb+nE+nQ
r,c,v=[],[],[]
def add(i,j,w):r.append(i);c.append(j);v.append(w)
fp=[{x:1/len(f) for x in f} for f in faces]
for i,f in enumerate(fp):
    for x,w in f.items():add(nb+nE+i,x,w)
vf=defaultdict(list);ve=defaultdict(list)
for i,f in enumerate(faces):
    for x in f:vf[x].append(i)
for k,e in E.items():
    ve[k[0]].append(k);ve[k[1]].append(k)
    if len(ef[k])==2:
        add(nb+e,k[0],.25);add(nb+e,k[1],.25)
        for i in ef[k]:
            for x,w in fp[i].items():add(nb+e,x,w*.25)
    else:add(nb+e,k[0],.5);add(nb+e,k[1],.5)
for x in range(nb):
    b=[k for k in ve[x] if len(ef[k])==1]
    if b:
        add(x,x,.75-0 if len(b)==2 else 1)
        if len(b)==2:
            for k in b:add(x,k[0]+k[1]-x,.125)
        continue
    n=len(vf[x])
    if not n:add(x,x,1);continue
    add(x,x,(n-3)/n)
    for i in vf[x]:
        for y,w in fp[i].items():add(x,y,w/n/n)
    for k in ve[x]:
        add(x,k[0],1/n/n);add(x,k[1],1/n/n)
S=sp.csr_matrix((v,(r,c)),shape=(N,nb))
SQ=[]
for i,f in enumerate(faces):
    n=len(f)
    for j in range(n):
        a=f[j];p=f[j-1];q=f[(j+1)%n]
        SQ.append([a,nb+E[(min(a,q),max(a,q))],nb+nE+i,nb+E[(min(a,p),max(a,p))]])
SQ=np.array(SQ);tri=np.concatenate([SQ[:,[0,1,2]],SQ[:,[0,2,3]]]).astype(np.uint32)
# weights top4
Wm=np.zeros((nb,len(bones)))
for bi,b in enumerate(bones):
    for x,w in W.get(b,[]):
        if x<nb:Wm[x,bi]=w
Ws=S@Wm;ix=np.argsort(-Ws,1)[:,:4];w4=np.take_along_axis(Ws,ix,1);w4/=w4.sum(1,keepdims=True)+1e-9
def b64(a):return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
out.update(n=int(N),tri=b64(tri),si=b64(ix.astype(np.uint8)),sw=b64(w4.astype(np.float32)))
jn=sorted(J);out['jn']=jn;out['pos']={};out['joints']={}
for k,p in P.items():
    out['pos'][k]=b64((S@p[:nb]).astype(np.float32));out['joints'][k]=[p[J[j]].mean(0).tolist() for j in jn]
json.dump(out,open('body.json','w'));sp.save_npz('S.npz',S)
print(N,len(tri))
for b in bones:
    if not any(s in b for s in('toe','finger','metac','levator','oris','risor','special','tongue','eye','orbic','jaw','tempor','ocul')):print(b,sk['bones'][b]['parent'],end=' | ')
