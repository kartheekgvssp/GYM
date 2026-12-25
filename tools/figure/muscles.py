import numpy as np,json,scipy.sparse as sp,base64
Z=np.load('all.npz');S=sp.load_npz('S.npz');o=json.load(open('body.json'));B={b['n']:b for b in o['bones']};bn=[b['n'] for b in o['bones']]
W=json.load(open('default_weights.mhw'))['weights'];nb=S.shape[1]
u8=lambda s,t:np.frombuffer(base64.b64decode(s),t)
tri=u8(o['tri'],np.uint32).reshape(-1,3)
def norms(P):
    n=np.zeros_like(P);f=np.cross(P[tri[:,1]]-P[tri[:,0]],P[tri[:,2]]-P[tri[:,0]])
    for k in range(3):np.add.at(n,tri[:,k],f)
    return n/np.linalg.norm(n,axis=1,keepdims=True).clip(1e-9)
def wt(names):
    w=np.zeros(nb)
    for n in names:
        for x,v in W.get(n,[]):
            if x<nb:w[x]+=v
    return S@w
IDS=['chest','lats','upper_back','lower_back','front_delts','side_delts','rear_delts','biceps','triceps','forearms','abs','obliques','quads','hamstrings','glutes','calves']
def sdf(px,py,poly):
    P=np.array(poly,float);d=np.full(px.shape,1e9);ins=np.zeros(px.shape,bool);n=len(P)
    for i in range(n):
        a=P[i];b=P[(i+1)%n];e=b-a;wx=px-a[0];wy=py-a[1];h=np.clip((wx*e[0]+wy*e[1])/(e@e),0,1)
        d=np.minimum(d,np.hypot(wx-e[0]*h,wy-e[1]*h));c=((a[1]<=py)&(b[1]>py))|((b[1]<=py)&(a[1]>py))
        with np.errstate(all='ignore'):ins^=c&(px<(b[0]-a[0])*(py-a[1])/(b[1]-a[1]+1e-12)+a[0])
    return np.where(ins,d,-d)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
FR=[('chest',[(.07,5.62),(1.1,5.78),(1.9,5.6),(2.25,5.1),(2.05,4.6),(1.5,4.2),(.9,4.02),(.3,4.08),(.07,4.35)],.6,.30),
 *[('abs',p,.26,.19) for p in([(.05,3.92),(.45,3.95),(.72,3.8),(.74,3.32),(.05,3.36)],[(.05,3.27),(.75,3.23),(.76,2.68),(.05,2.72)],[(.05,2.63),(.76,2.59),(.74,2.0),(.05,2.02)])],
 ('abs',[(.05,1.92),(.72,1.9),(.62,1.2),(.3,.5),(.05,.4)],.35,.10),
 ('obliques',[(.9,2.75),(1.5,3.0),(1.95,2.5),(1.95,1.7),(1.4,1.25),(.88,1.75)],.35,.13),
 *[('obliques',[(.95,3.62-.4*i),(1.45,4.02-.4*i),(2.0,4.12-.4*i),(2.0,3.85-.4*i),(1.4,3.68-.4*i),(.98,3.42-.4*i)],.16,.14) for i in range(3)],
 ('upper_back',[(.3,6.75),(.75,6.5),(1.75,6.1),(1.0,6.02),(.42,6.1)],.2,.08)]
BK=[('upper_back',[(.04,7.0),(.4,6.75),(1.0,6.35),(1.85,6.05),(1.9,5.75),(1.1,5.45),(.6,4.7),(.04,3.55)],.45,.17),
 ('upper_back',[(1.0,5.33),(1.85,5.6),(2.15,5.1),(2.0,4.85),(1.3,4.72),(.78,4.85)],.3,.18),
 ('lats',[(.68,4.68),(1.3,4.6),(2.1,4.72),(2.1,3.9),(1.7,2.9),(1.0,2.0),(.55,2.2),(.42,3.4),(.45,4.0)],.5,.22),
 ('lower_back',[(.04,3.35),(.3,3.5),(.38,2.6),(.5,1.8),(.35,1.3),(.04,1.2)],.3,.24),
 ('glutes',[(.05,1.1),(.6,1.6),(1.5,1.45),(2.0,.8),(1.95,-.1),(1.3,-.5),(.3,-.45),(.05,.0)],.6,.16)]
AR=[('front_delts',[(-70,-.1),(-20,-.35),(25,-.4),(42,-.05),(56,.46),(20,.42),(-45,.2)],.32,.25),
 ('side_delts',[(28,-.45),(110,-.45),(104,.0),(80,.55),(60,.48),(46,-.05)],.3,.24),
 ('rear_delts',[(114,-.4),(170,-.3),(215,-.05),(180,.2),(115,.44),(86,.52),(108,.0)],.32,.25),
 ('biceps',[(-68,.34),(-3,.28),(-2,.92),(-30,.97),(-62,.7)],.24,.23),('biceps',[(1,.3),(34,.46),(50,.62),(42,.85),(8,.97),(1,.92)],.24,.22),
 (None,[(54,.56),(84,.6),(78,.92),(48,.9)],.15,.05),
 ('triceps',[(92,.52),(125,.36),(176,.3),(177,.7),(135,.84),(90,.74)],.26,.22),('triceps',[(181,.25),(255,.22),(280,.45),(262,.75),(215,.9),(181,.72)],.26,.22)]
FA=[('forearms',p,.2,.13) for p in([(-85,.0),(-18,.02),(-8,.55),(-45,.75),(-82,.5)],[(-13,-.02),(50,-.15),(62,.4),(25,.8),(-3,.55)],[(56,-.12),(118,.0),(114,.55),(85,.8),(67,.4)],[(124,.02),(188,.05),(196,.5),(165,.8),(120,.55)],[(194,.05),(272,.0),(272,.5),(215,.7)])]
TH=[('quads',[(-20,.08),(20,.06),(27,.45),(13,.86),(-9,.86),(-24,.45)],.38,.2),('quads',[(27,.1),(80,.08),(102,.45),(80,.85),(35,.94),(19,.86),(33,.45)],.42,.23),
 ('quads',[(-29,.46),(-55,.52),(-78,.78),(-55,.98),(-20,.96),(-14,.86)],.32,.24),(None,[(-28,.08),(-95,.06),(-98,.5),(-62,.5),(-32,.42)],.35,.05),
 ('hamstrings',[(112,.2),(176,.16),(177,.66),(150,1.0),(118,.98),(110,.5)],.38,.2),('hamstrings',[(182,.16),(245,.18),(252,.55),(238,1.0),(205,1.0),(182,.66)],.38,.2)]
SH=[('calves',[(100,.02),(177,.04),(177,.44),(145,.5),(98,.4)],.32,.25),('calves',[(182,.04),(262,.02),(272,.36),(230,.53),(182,.47)],.32,.25),('calves',[(85,.42),(100,.46),(150,.54),(220,.57),(270,.42),(255,.7),(205,.88),(150,.88),(100,.7)],.3,.05),(None,[(8,.06),(62,.04),(66,.5),(25,.9),(8,.6)],.25,.05)]
res={}
adj=sp.coo_matrix((np.ones(len(tri)*6),(np.r_[tri[:,0],tri[:,1],tri[:,2],tri[:,1],tri[:,2],tri[:,0]],np.r_[tri[:,1],tri[:,2],tri[:,0],tri[:,0],tri[:,1],tri[:,2]])),shape=(o['n'],)*2).tocsr();adj.data[:]=1;L=sp.diags(1/np.asarray(adj.sum(1)).ravel())@adj
for sx in'mf':
    k=sx+'_average_average';P=S@Z[k][:nb];N=norms(P);J=dict(zip(o['jn'],[np.array(p) for p in o['joints'][k]]));JM=dict(zip(o['jn'],[np.array(p) for p in o['joints']['m_average_average']]))
    h=lambda b,J=J:J[B[b]['h']]
    ys=[h(b)[1] for b in('foot.L','lowerleg01.L','upperleg01.L','spine05.L'[:7],'spine03','spine01','neck01','head')];ym=[h(b,JM)[1] for b in('foot.L','lowerleg01.L','upperleg01.L','spine05','spine03','spine01','neck01','head')]
    ys[2]-=.01;ym[2]-=.01
    X=np.abs(P[:,0]);Y=np.interp(P[:,1],ys,ym);sc=np.interp(Y,[1.1,2.6,4.6,6],[1.0 if sx=='m' else 1.1,1 if sx=='m' else .86,1 if sx=='m' else .86,h('upperarm01.L')[0]/2.05]);X=X/sc
    n=len(P);M=np.zeros((n,16));H=np.zeros((n,16));H0=np.zeros(n);fc=np.zeros(n);bf=np.zeros(n)
    def put(name,s,w,amp,cw,fib):
        global H0
        dome=np.where(s>0,1-(1-np.clip(s/(w*1.35),0,1))**2.0,0)*cw;m=np.clip(.5+s/.3,0,1)*cw
        if name:
            i=IDS.index(name);new=dome*amp>H[:,i];H[new,i]=(dome*amp)[new];M[:,i]=np.maximum(M[:,i],m)
        else:H0[:]=np.maximum(H0,dome*amp)
        b=(m>bf);fc[b]=fib[b];bf[b]=m[b]
    # groups
    arm=wt([f'{b}.{s}' for b in('upperarm01','upperarm02') for s in'LR']);fore=wt([f'{b}.{s}' for b in('lowerarm01','lowerarm02') for s in'LR']);sho=wt([f'{b}.{s}' for b in('shoulder01',) for s in'LR'])
    th=wt([f'{b}.{s}' for b in('upperleg01','upperleg02') for s in'LR']);shin=wt([f'{b}.{s}' for b in('lowerleg01','lowerleg02') for s in'LR'])
    tor=wt(['spine01','spine02','spine03','spine04','spine05','root','neck01','neck02']+[f'{b}.{s}' for b in('clavicle','shoulder01','pelvis','breast') for s in'LR'])
    tf=ss(.0,.35,tor+.55*th+.5*arm)
    front=ss(-.25,.15,N[:,2]);back=ss(-.25,.15,-N[:,2])
    ins=np.array([2.3,5.3])
    for nm,p,w,a in FR:
        fib=(np.arctan2(Y-ins[1],ins[0]-X)*2.2 if nm=='chest' else (Y*1.2-X*.5 if nm=='obliques' else X)) ;put(nm,sdf(X,Y,p),w,a,front*tf*(1-ss(.7,.95,arm)),fib)
    for nm,p,w,a in BK:
        fib=(np.arctan2(Y-5.2,2.4-X)*2.2 if nm in('lats','upper_back') else X);put(nm,sdf(X,Y,p),w,a,back*tf*(1-ss(.7,.95,arm)),fib)
    PX=P.copy();PX[:,0]=np.abs(P[:,0])
    def limb(a,b,f,r,L,polys,cw):
        A,Bb=h(a),h(b) if isinstance(b,str) else b;ax=Bb-A;Ln=np.linalg.norm(ax);ax/=Ln;f=f-ax*(f@ax);f/=np.linalg.norm(f);l=np.cross(ax,f);l=l if l[0]>0 else -l
        q=PX-A;t=q@ax/Ln;ph=np.degrees(np.arctan2(q@l,q@f));k=np.pi/180*r
        for nm,p,w,am in polys:
            hi=max(x for x,_ in p);lo=min(x for x,_ in p);c=(hi+lo)/2;pp=(ph-c+180)%360-180+c
            put(nm,sdf(pp*k,t*L,[(x*k,y*L) for x,y in p]),w*(1 if sx=='m' else .9),am,cw,pp*k)
    el=h('lowerarm01.L');wr=h('wrist.L');fw=(wr-el)/np.linalg.norm(wr-el)
    limb('upperarm01.L','lowerarm01.L',fw,.5,2.5,AR,ss(.0,.5,arm+1.0*sho+.3*fore)*ss(.75,1.1,PX[:,0]))
    ua=(el-h('upperarm01.L'));limb('lowerarm01.L','wrist.L',-ua+fw*0,.42,2.6,FA,ss(.35,.75,fore))
    z=np.array([0,0,1.]);limb('upperleg01.L','lowerleg01.L',z,.85,4.2,TH,ss(.45,.85,th)*(1-.9*back*ss(-.7,-.2,Y)));limb('lowerleg01.L','foot.L',z,.55,4.4,SH,ss(.4,.8,shin))
    # clothes
    hipY=h('upperleg01.L',JM)[1]
    leg=ss(.0,.1,tor+th);low=-.62 if sx=='m' else -.75;cl=np.clip(.5+np.minimum(1.42-Y,Y-low)/.5,0,1)*(leg>0)*(1-ss(.1,.3,arm+fore))*(PX[:,0]<3.2)*(wt([b for b in bn if 'finger' in b or 'metac' in b or 'wrist' in b])<.05)
    top=np.zeros(n)
    if sx=='f':
        neck=np.where(N[:,2]>0,4.95+.5*ss(.5,1.2,X),5.2);band=np.minimum(Y-3.35,neck-Y);strap=np.minimum(.26-np.abs(X-1.2),np.minimum(Y-4.6,7-Y));top=np.clip(.5+np.maximum(band,strap)/.4,0,1)*(1-ss(.45,.7,arm))*(tor>.05)
    scalp=np.zeros(n);hd=h('head')[1];hb=P[:,1]-hd;hz=P[:,2]
    hw=wt(['head']);hc=(P[hw>.9,2].max()+P[hw>.9,2].min())/2;print(sx,'head',P[hw>.9].min(0),P[hw>.9].max(0),hc,hd)
    scalp=np.where(hw>.2,np.clip(.5+(hb-(.12+.55*ss(-.75,-.1,hz-hc)+.55*ss(.1,.75,hz-hc)))/.3,0,1),0)
    ears=(np.abs(P[:,0])>.80)&(hb<1.05)&(np.abs(hz-hc)<.55);scalp=np.where(ears,0,scalp)
    for _ in range(2):H=.5*H+.5*(L@H);H0=.5*H0+.5*(L@H0)
    M=.5*M+.5*(L@M);cl=.5*cl+.5*(L@cl);top=.5*top+.5*(L@top);scalp=.5*scalp+.5*(L@scalp)
    res[sx]={'M':M,'H':H,'H0':H0,'f':fc,'cl':cl,'top':top,'scalp':scalp}
pos={}
b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
for k in list(o['pos']):
    P=S@Z[k][:nb];r=res[k[0]];c=ss(.35,.65,np.clip(np.maximum(r['cl'],r['top']),0,1))[:,None]
    Q=P.copy()
    for _ in range(40):Q=Q+(L@Q-Q)*c*.6
    ct=ss(.35,.65,np.clip(r['top'],0,1))[:,None]
    for _ in range(220):Q=Q+(L@Q-Q)*ct*.6
    Q=Q+norms(Q)*c*.05;Q=Q+norms(Q)*ss(.4,.7,r['scalp'])[:,None]*.05;o['pos'][k]=b64(Q.astype(np.float32))
o['att']={s:{'M':b64((r['M']*255).astype(np.uint8)),'H':b64(np.clip(r['H']*700,0,255).astype(np.uint8)),'H0':b64((r['H0']*700).astype(np.uint8)),'f':b64(r['f'].astype(np.float32)),'c':b64((np.stack([r['cl'],r['top'],r['scalp']],1)*255).astype(np.uint8))} for s,r in res.items()}
json.dump(o,open('body2.json','w'))
