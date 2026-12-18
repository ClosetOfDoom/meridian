import json,os,sys,time,urllib.request
R=os.path.expanduser('~/mnt/dev/meridian');K=open(R+'/.meshykey').read().strip()
B='https://api.meshy.ai/openapi/v2/text-to-3d'
def call(url,data=None):
    rq=urllib.request.Request(url,data=json.dumps(data).encode() if data else None,headers={'Authorization':'Bearer '+K,'Content-Type':'application/json'})
    return json.load(urllib.request.urlopen(rq,timeout=60))
KEYS={'rotating ring space station':'station_ring','Tall orbital trade':'station_spire','single-seat space fighter':'fighter','cargo freighter':'freighter','Alien crystalline':'mothership','Communications satellite':'satellite','mining ship':'miner','warp gate':'warpgate'}
L=call(B+'?page_size=30&sort_by=-created_at')
L=L if isinstance(L,list) else L.get('result',L)
prev={};refs={}
for t in L:
    for s,k in KEYS.items():
        if s in t.get('prompt',''):
            if t['mode']=='preview' if 'mode' in t else not t.get('preview_task_id'):prev.setdefault(k,t)
            else:refs.setdefault(k,t)
print({k:(v['id'][:6],v['status']) for k,v in prev.items()},{k:(v['id'][:6],v['status']) for k,v in refs.items()},flush=True)
json.dump({'prev':{k:v['id'] for k,v in prev.items()},'ref':{k:v['id'] for k,v in refs.items()}},open('/tmp/mtasks.json','w'))
