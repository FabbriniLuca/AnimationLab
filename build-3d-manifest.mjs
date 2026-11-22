import fs from 'node:fs';
import {supportedClips,durations} from './animations3d.js';
const capabilities={modelVersion:'0.5.0',supportedClips,durations,implementation:'procedural in animations3d.js; no embedded GLB animations',propsSource:'props3d.js',armStyle:{id:'balanced-fixed-length',version:'2.1.0',source:'arms3d.js',upperLength:.49,lowerLength:.49,maxReach:.94},props:['smartphone','laptop','chair','sofa','desk'],screenOrientation:'towards Ohana'};
fs.writeFileSync(new URL('./animation-capabilities.json',import.meta.url),JSON.stringify(capabilities,null,2));
const url=new URL('./models/model-manifest.json',import.meta.url),m=JSON.parse(fs.readFileSync(url));Object.assign(m,{supportedClips,animationImplementation:capabilities.implementation,propsSource:'props3d.js',armStyle:capabilities.armStyle,bodyThicknessApprox:2.2});fs.writeFileSync(url,JSON.stringify(m,null,2));console.log(supportedClips.length+' local 3D clips declared.');
