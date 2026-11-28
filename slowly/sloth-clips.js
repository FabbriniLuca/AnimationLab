// Independent Slowly library: does not import or replace the Ohana catalogue.
export const clips = Object.freeze([
  {id:'idle', name:'Un respiro alla volta', duration:6, loop:true, context:'Seduto sul desktop', description:'Respira piano, inclina appena la testa e sbatte gli occhi.'},
  {id:'walk', name:'Due piccoli passi', duration:4, loop:true, context:'Lungo la barra delle applicazioni', description:'Cammina con passi alternati, peso sul piede e braccia morbide.'},
  {id:'appear', name:'Eccomi qui', duration:2, loop:false, context:'Dal bordo dello schermo', description:'Le mani afferrano il bordo, poi testa e corpo risalgono.'},
  {id:'wave', name:'Un saluto gentile', duration:2, loop:false, context:'Richiama l’attenzione', description:'Alza una mano, saluta e la riporta lentamente al fianco.'},
  {id:'eye_rest', name:'Riposa gli occhi', duration:3, loop:false, context:'Pausa occhi · 20 secondi', description:'Porta le mani agli occhi, li chiude e riapre con calma.'},
  {id:'stretch', name:'Spalle leggere', duration:4, loop:false, context:'Pausa postura · 1 minuto', description:'Solleva entrambe le braccia, si allunga e si inclina da un lato all’altro.'},
  {id:'drink', name:'Un sorso di calma', duration:4, loop:false, context:'Durante la pausa', description:'Solleva una tazza, la porta alla bocca, beve e la abbassa.'},
  {id:'sleep', name:'Un piccolo riposo', duration:6, loop:true, context:'PC inattivo', description:'Occhi chiusi, testa appoggiata e respiro lento. Nessun movimento di cammino.'},
  {id:'celebrate', name:'Ben fatto', duration:2, loop:false, context:'Pausa completata', description:'Un piccolo saltello morbido e le braccia aperte, senza effetti lampeggianti.'},
  {id:'disappear', name:'Torno fra poco', duration:2, loop:false, context:'Sotto il bordo dello schermo', description:'Si gira appena, si appoggia con le mani e scende dietro il bordo.'},
  {id:'impatient', name:'Quando vuoi, sono qui', duration:3, loop:false, context:'Pausa rimandata', description:'Inclina la testa, appoggia le mani sui fianchi e picchietta un piede con discrezione.'}
].map(Object.freeze));

export const getClip = id => clips.find(c => c.id === id) ?? clips[0];
const clamp = x => Math.max(0, Math.min(1, x));
export const smooth = x => { x = clamp(x); return x*x*(3-2*x); };
const windowed = (t,a,b,c,d) => smooth((t-a)/(b-a)) * (1-smooth((t-c)/(d-c)));

// Absolute poses make seeking/restart/export independent of playback history.
export function samplePose(id, seconds, {intensity=1, reduced=false, loop}={}) {
  const clip = getClip(id);
  if (clip.id !== id) throw new RangeError('Unknown Slowly clip: '+id);
  if (!Number.isFinite(seconds) || seconds < 0) throw new RangeError('Time must be finite and nonnegative');
  if (!Number.isFinite(intensity) || intensity < 0 || intensity > 1.5) throw new RangeError('Intensity must be 0..1.5');
  const repeat = loop ?? clip.loop;
  const t = repeat ? seconds % clip.duration : Math.min(seconds, clip.duration);
  const u = t / clip.duration, tau = Math.PI*2, cycle = Math.sin(u*tau);
  const p = {x:0,y:0,yaw:0,lean:0,headX:0,headZ:0,breath:0,eyes:1,
    leftArmX:0,rightArmX:0,leftArmZ:.07,rightArmZ:-.07,leftElbow:0,rightElbow:0,
    leftLeg:0,rightLeg:0,leftFoot:0,rightFoot:0,seated:0,cup:0,cupTilt:0};
  if (id === 'idle') {
    p.seated=1; p.breath=.018*cycle; p.headZ=.025*Math.sin(u*tau);
    p.eyes=1-.97*windowed(t,1.35,1.43,1.50,1.60);
  }
  if (id === 'walk') {
    const step=Math.sin(u*tau*2); p.x=.72*Math.sin(u*tau); p.y=.045*(1-Math.cos(u*tau*4));
    p.leftLeg=.36*step; p.rightLeg=-.36*step; p.leftArmX=-.24*step; p.rightArmX=.24*step;
    p.yaw=1.15*Math.tanh(4*Math.cos(u*tau)); p.lean=.03*step;
  }
  if (id === 'appear' || id === 'disappear') {
    const q = id === 'appear' ? u : 1-u;
    p.y=-4.65*(1-smooth(q));
    const hold=1-smooth((q-.52)/.48);
    p.leftArmX=-2.5*hold; p.rightArmX=-2.5*hold; p.leftElbow=-.3*hold; p.rightElbow=-.3*hold;
    p.headX=-.1*hold; p.lean=-.04*Math.sin(q*Math.PI);
  }
  if (id === 'wave') {
    const w=windowed(t,0,.5,1.45,2);
    p.rightArmZ=2.45*w + .20*Math.sin(t*16)*w; p.rightArmX=-.16*w;
    p.headZ=.08*w; p.rightElbow=-.18*w;
  }
  if (id === 'eye_rest') {
    const w=windowed(t,0,.7,2.25,3);
    p.leftArmX=-2.2*w; p.rightArmX=-2.2*w;
    p.leftArmZ=.32*w; p.rightArmZ=-.32*w;
    p.leftElbow=-.95*w; p.rightElbow=-.95*w;
    p.eyes=1-.97*w; p.headX=.10*w;
  }
  if (id === 'stretch') {
    const w=windowed(t,0,.8,3.2,4);
    p.leftArmZ=-2.75*w; p.rightArmZ=2.75*w;
    p.lean=.14*Math.sin(u*tau)*w; p.headZ=-p.lean*.7; p.breath=.045*w; p.eyes=1-.4*w;
  }
  if (id === 'drink') {
    const w=windowed(t,0,1.15,2.6,4);
    p.cup=1; p.rightArmX=-1.15*w; p.rightArmZ=-1.0*w; p.rightElbow=-1.8*w; p.cupTilt=-.4*w;
    p.headX=.10*w; p.eyes=1-.65*windowed(t,1.1,1.5,2.5,2.9);
  }
  if (id === 'sleep') {
    p.seated=1; p.headZ=.20; p.headX=.14; p.eyes=.025; p.breath=.028*cycle;
    p.leftElbow=-.45; p.rightElbow=-.45;
  }
  if (id === 'celebrate') {
    const w=windowed(t,0,.35,1.25,2);
    p.leftArmZ=-2.1*w; p.rightArmZ=2.1*w;
    p.y=.22*Math.pow(Math.sin(Math.PI*u),2); p.eyes=1-.55*w; p.headZ=.06*Math.sin(u*tau);
  }
  if (id === 'impatient') {
    const w=windowed(t,0,.5,2.4,3);
    p.headZ=.16*w; p.leftArmZ=.42*w; p.rightArmZ=-.42*w;
    p.leftElbow=-.55*w; p.rightElbow=-.55*w;
    p.rightFoot=.10*Math.pow(Math.sin(t*7),2)*w; p.eyes=1-.2*w;
  }
  for (const key of Object.keys(p)) if (!['eyes','cup','seated'].includes(key)) p[key] *= intensity;
  if (reduced) {
    // Stable representative pose: retain the meaning without movement, blinking or disappearance.
    const still = samplePose(id, clip.duration * (id==='appear' || id==='disappear' ? 1 : .5), {intensity:.35,reduced:false,loop:false});
    still.x=0; still.y=0; still.yaw=0; still.breath=0; still.leftFoot=still.rightFoot=0;
    still.leftLeg=still.rightLeg=0; still.eyes=id==='sleep' ? .025 : 1;
    return still;
  }
  return p;
}
