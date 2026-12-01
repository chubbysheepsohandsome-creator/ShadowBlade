import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, quantize, mergeDocuments, unpartition, flatten, join } from '@gltf-transform/functions';
import fs from 'fs';
import { MeshoptEncoder } from 'meshoptimizer';
import { meshopt } from '@gltf-transform/functions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const files = [];for (const k of ['car','com','sub','road','boat']) for (const f of fs.readdirSync('/tmp/kg/'+k).filter(f=>f.endsWith('.glb')).sort()) files.push(k+'/'+f);
const doc = new Document(); doc.createBuffer();
for (const f of files) { const d = await io.read('/tmp/kg/' + f); const scene = d.getRoot().getDefaultScene() || d.getRoot().listScenes()[0]; const root = d.createNode(f.replace('.glb', '').replace('/','_')); for (const n of scene.listChildren()) { scene.removeChild(n); root.addChild(n) } scene.addChild(root); mergeDocuments(doc, d) }
const scenes = doc.getRoot().listScenes(); const main = scenes[0]; for (const s of scenes.slice(1)) { for (const n of s.listChildren()) { s.removeChild(n); main.addChild(n) } s.dispose() }
await MeshoptEncoder.ready;io.registerDependencies({'meshopt.encoder':MeshoptEncoder});await doc.transform(unpartition(), dedup(), prune(), weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
const tex = doc.getRoot().listTextures(); console.log('textures', tex.length, tex.map(t => t.getImage().byteLength));
await io.write('/tmp/kenney.glb', doc); console.log('size', fs.statSync('/tmp/kenney.glb').size, 'nodes', main.listChildren().length);
