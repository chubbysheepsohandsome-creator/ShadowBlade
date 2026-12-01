import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { getBounds } from '@gltf-transform/core';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const d = await io.read('/tmp/kenney.glb'); const sc=d.getRoot().listScenes()[0];
for (const n of sc.listChildren()) { const b=getBounds(n); const sz=b.max.map((v,i)=>(v-b.min[i]).toFixed(2)); const kids=[];n.traverse(c=>{if(c!==n)kids.push(c.getName())}); console.log(n.getName(), sz.join('x'), 'min', b.min.map(v=>v.toFixed(2)).join(','), n.getName().startsWith('car')?kids.join(' '):kids.length) }
