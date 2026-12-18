import json,os,time,urllib.request
R=os.path.expanduser('~/mnt/dev/meridian');K=open(R+'/.meshykey').read().strip()
B='https://api.meshy.ai/openapi/v2/text-to-3d'
def call(url,data=None):
    rq=urllib.request.Request(url,data=json.dumps(data).encode() if data else None,headers={'Authorization':'Bearer '+K,'Content-Type':'application/json'})
    return json.load(urllib.request.urlopen(rq,timeout=60))
prev=json.load(open('/tmp/mtasks.json'))['prev']
wp=call(B,{'mode':'preview','prompt':'Ancient circular warp gate portal ring with glowing runes, floating stone segments and energy arcs, stylized comic game asset, clean toon shading, bold readable silhouette, single isolated object, no background','ai_model':'meshy-6','topology':'triangle','target_polycount':20000,'should_remesh':True})['result'];prev['warpgate']=wp
print('wp submitted',flush=True)
def wait(i):
    while True:
        t=call(B+'/'+i)
        if t['status'] in('SUCCEEDED','FAILED','CANCELED'):return t
        time.sleep(6)
ref={}
for k,i in prev.items():
    if wait(i)['status']!='SUCCEEDED':print('FAIL prev',k,flush=True);continue
    ref[k]=call(B,{'mode':'refine','preview_task_id':i,'enable_pbr':False})['result'];print('refine',k,flush=True)
json.dump(ref,open('/tmp/mref.json','w'))
for k,i in ref.items():
    t=wait(i)
    if t['status']!='SUCCEEDED':print('FAIL ref',k,t.get('task_error'),flush=True);continue
    urllib.request.urlretrieve(t['model_urls']['glb'],R+'/assets/cosmos/'+k+'.glb');print('saved',k,os.path.getsize(R+'/assets/cosmos/'+k+'.glb'),flush=True)
print('DONE',flush=True)
