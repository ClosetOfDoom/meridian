// MATERIAŁ CELU: jedno miejsce dla obrazu (vfx/impacts.js), dźwięku (step-audio.js) i miecza (blade-contact.js), żeby to samo trafienie
// wyglądało i brzmiało tak samo. r: wynik trafienia z F.combat (typ 'armor'|'break'|'immune'|'resist'|'shield'), gdy jest znany.
const HULL={fighter:'hull',cutter:'hull',transport:'hull',miner:'metal',freighter:'armor',mother:'shield',wreck:'metal'};
export function materialOf(kind,o,r=null){
 const t=r?.type;
 if(t==='shield')return 'shield';
 if(kind==='beast'){if(t==='armor'||t==='break'||t==='immune')return 'armor';return t!=='weak'&&o?.encounter?.plates?.some?.(q=>q.hp>0)?'armor':'flesh'}
 if(kind==='rock')return o?.fx&&o?.spin?'ice':'rock';
 if(kind==='solid')return o?.wood?'wood':'metal';
 if(kind==='ship')return t==='resist'&&HULL[o?.type]!=='shield'?'armor':HULL[o?.type]||'metal';
 if(kind==='mob')return o?.heavy||o?.armored?'armor':'flesh';
 return 'flesh'}
