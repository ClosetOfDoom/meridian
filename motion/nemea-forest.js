// LAS NEMEI: silnik lasu (motion/forest.js) z opisem biomu motion/biome-nemea.js.
import {forest} from './forest.js';
import {NEMEA} from './biome-nemea.js';
export {BAND} from './forest.js';
export const nemeaForest=(G,b,root,ground,o)=>forest(G,b,root,ground,{...o,bio:NEMEA});
