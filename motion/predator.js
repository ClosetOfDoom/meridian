/* DRAPIEŻNIK NEMEI – wejście dla kodu, który zna go po nazwie. Opis gatunku: motion/species.js, ciało w grze: motion/creature.js (wspólne dla rodziny),
   model: tools/blender/species/predator_nemea.py -> assets/forge/predator_nemea/predator_nemea.glb. */
import {creature} from './creature.js';
import {SPECIES} from './species.js';
const NEMEA=SPECIES.predator_nemea;
export const NAME=NEMEA.name,FILE=NEMEA.file,GAITS=NEMEA.gaits,LODS=NEMEA.lods;
export const predator=(G,gltf)=>creature(G,gltf,NEMEA);
