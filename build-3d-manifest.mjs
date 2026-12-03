import fs from 'node:fs';
import {supportedClips,durations} from './animations3d.js';
import {armStyle} from './arms3d.js';
const catalog=JSON.parse(fs.readFileSync(new URL('./catalogo-animazioni.json',import.meta.url)));
const loopClips=supportedClips.filter(id=>catalog.clips.find(clip=>clip.id===id)?.loop);
const capabilities={loopClips,modelVersion:'0.5.0',supportedClips,durations,implementation:'procedural in animations3d.js; no embedded GLB animations',propsSource:'props3d.js',armStyle:{id:'balanced-fixed-length',version:'2.2.0',...armStyle,source:'arms3d.js'},props:['smartphone','laptop','chair','sofa','desk'],screenOrientation:'towards Ohana'};
fs.writeFileSync(new URL('./animation-capabilities.json',import.meta.url),JSON.stringify(capabilities,null,2));
const url=new URL('./models/model-manifest.json',import.meta.url),m=JSON.parse(fs.readFileSync(url));Object.assign(m,{supportedClips,animationImplementation:capabilities.implementation,propsSource:'props3d.js',armStyle:capabilities.armStyle,bodyThicknessApprox:2.2});fs.writeFileSync(url,JSON.stringify(m,null,2));console.log(supportedClips.length+' local 3D clips declared.');
