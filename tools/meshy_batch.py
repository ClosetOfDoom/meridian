import json,os,sys,time,urllib.request
R=os.path.expanduser('~/mnt/dev/meridian')
K=open(R+'/.meshykey').read().strip()
B='https://api.meshy.ai/openapi/v2/text-to-3d'
def call(url,data=None):
    rq=urllib.request.Request(url,data=json.dumps(data).encode() if data else None,headers={'Authorization':'Bearer '+K,'Content-Type':'application/json'})
    return json.load(urllib.request.urlopen(rq,timeout=60))
STYLE=', stylized comic game asset, clean toon shading, bold readable silhouette, single isolated object, no background'
M={
 'station_ring':'Large rotating ring space station with central hub, four spokes, lit windows and docking arms, orange and teal hull',
 'station_spire':'Tall orbital trade station: vertical tower core with stacked habitat rings, big solar panel wings, antenna spires and docking bays',
 'fighter':'Small sleek single-seat space fighter with swept wings, twin engines and glowing cockpit, orange accents',
 'freighter':'Long heavy space cargo freighter with rows of container modules, bridge tower at the front and large engine block at the back',
 'mothership':'Alien crystalline mothership, elegant curved hull with glowing amber crystals and organic ribs, majestic',
 'satellite':'Communications satellite with big parabolic dish, two long solar panel arrays and antenna booms',
 'miner':'Chunky space mining ship with drill arm, cargo bay and floodlights, worn industrial look',
 'warpgate':'Ancient circular warp gate portal ring with glowing runes, floating stone segments and energy arcs',
}
only=sys.argv[1:] or list(M)
ids={}
for k in only:
    r=call(B,{'mode':'preview','prompt':M[k]+STYLE,'ai_model':'meshy-6','topology':'triangle','target_polycount':20000,'should_remesh':True})
    ids[k]=r['result'];print('preview',k,flush=True)
def wait(tid):
    while True:
        t=call(B+'/'+tid)
        if t['status'] in('SUCCEEDED','FAILED','CANCELED'):return t
        time.sleep(8)
ref={}
for k,i in ids.items():
    t=wait(i)
    if t['status']!='SUCCEEDED':print('FAIL preview',k,t.get('task_error'),flush=True);continue
    ref[k]=call(B,{'mode':'refine','preview_task_id':i,'enable_pbr':False})['result'];print('refine',k,flush=True)
for k,i in ref.items():
    t=wait(i)
    if t['status']!='SUCCEEDED':print('FAIL refine',k,t.get('task_error'),flush=True);continue
    u=t['model_urls']['glb']
    urllib.request.urlretrieve(u,R+'/assets/cosmos/'+k+'.glb');print('saved',k,os.path.getsize(R+'/assets/cosmos/'+k+'.glb'),flush=True)
print('DONE',flush=True)
