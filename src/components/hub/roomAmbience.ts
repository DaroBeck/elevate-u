"use client";

import type { RoomPreferences } from "@/lib/studyRoom";

/** Original, local Web Audio ambience. No microphone, downloads or network. */
export async function createRoomAmbience(sound: RoomPreferences["sound"], volume: number) {
  const Audio = window.AudioContext ?? (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!Audio) throw new Error("Audio isn't available in this browser.");
  const context = new Audio();
  try {
    await context.resume();
    const buffer = context.createBuffer(1,context.sampleRate*9,context.sampleRate);
    const samples=buffer.getChannelData(0);
    let brown=0,pinkA=0,pinkB=0,pinkC=0,crackle=0,drip=0;
    for(let i=0;i<samples.length;i++) {
      const white=Math.random()*2-1;
      brown=(brown+.025*white)/1.025;
      pinkA=.997*pinkA+.035*white;pinkB=.95*pinkB+.09*white;pinkC=.55*pinkC+.22*white;
      // Soft irregular transients at low amplitudes, not alarming loud pops.
      crackle=(crackle*.965)+(Math.random()<.0005?(Math.random()-.5)*.25:0);
      drip=drip*.994+(Math.random()<.0009?.035:0);
      samples[i]=sound==="rain"?white*.48+brown*1.7:sound==="pink"?pinkA*.42+pinkB*.45+pinkC*.43+white*.13:
        sound==="fireplace"?brown*2.2+white*.08+crackle:sound==="stream"?brown*1.9+pinkC*.45+drip*Math.sin(i*.29):
        sound==="fan"?brown*1.55+white*.07:brown*3;
    }
    const fade=Math.round(context.sampleRate*.025);
    for(let i=0;i<fade;i++){
      const g=i/fade;samples[i]*=g;samples[samples.length-1-i]*=g;
    }
    const source=context.createBufferSource();
    source.buffer=buffer;source.loop=true;
    const filter=context.createBiquadFilter();
    filter.type="lowpass";
    filter.frequency.value={rain:2800,noise:400,waves:1050,breeze:1700,fireplace:1050,pink:3800,stream:3200,fan:470}[sound];
    const motion=context.createGain();
    motion.gain.value=sound==="waves"?.55:sound==="breeze"?.7:.88;
    const oscillators:OscillatorNode[]=[];
    if(sound==="waves"||sound==="breeze"||sound==="stream") {
      const oscillator=context.createOscillator();
      oscillator.frequency.value=sound==="waves"?.14:sound==="breeze"?.21:.36;
      const depth=context.createGain();depth.gain.value=sound==="waves"?.34:sound==="breeze"?.17:.07;
      oscillator.connect(depth).connect(motion.gain);oscillator.start();oscillators.push(oscillator);
    }
    const gain=context.createGain();
    source.connect(filter).connect(motion).connect(gain).connect(context.destination);
    if(sound==="fan"){
      const oscillator=context.createOscillator(),hum=context.createGain();
      oscillator.frequency.value=86;hum.gain.value=.025;
      oscillator.connect(hum).connect(gain);oscillator.start();oscillators.push(oscillator);
    }
    gain.gain.value=0;gain.gain.setTargetAtTime(Math.max(0,Math.min(1,volume/100))*.34,context.currentTime,.14);
    source.start();
    return {
      volume(next:number){gain.gain.setTargetAtTime(Math.max(0,Math.min(1,next/100))*.34,context.currentTime,.06);},
      stop(){
        try{source.stop();oscillators.forEach(oscillator=>oscillator.stop());}catch{/* already ended */}
        void context.close().catch(()=>{});
      },
    };
  }catch(error){void context.close().catch(()=>{});throw error;}
}
