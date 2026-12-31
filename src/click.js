// Gesture-unlocked, local button clicks. Game audio stays with the cartridge.
function keySound() {
  let ctx, sample, gain;
  function play(volume) {
    if (!volume || document.hidden) return;
    try {
      if (!ctx) {
        const Audio=window.AudioContext||window.webkitAudioContext;
        if (!Audio) return;
        ctx=new Audio();
        gain=ctx.createGain();
        gain.connect(ctx.destination);
        const rate=24000;
        sample=ctx.createBuffer(1,816,rate);
        const data=sample.getChannelData(0);
        let seed=379,phase=0,noise=0;
        for (let j=0;j<data.length;j++) {
          seed=(Math.imul(seed,1664525)+1013904223)>>>0;
          noise+=.34*(seed/2147483648-1-noise);
          const t=j/rate, envelope=Math.min(1,t/.002)*(1-t/.034)**2;
          phase+=2*Math.PI*319*Math.pow(126/319,t/.034)/rate;
          data[j]=envelope*(.04*Math.sin(phase)+.05*noise*Math.max(0,1-t/.018));
        }
      }
      if (ctx.state!=='running') ctx.resume().catch(()=>{});
      gain.gain.value=volume/100;
      const src=ctx.createBufferSource();
      src.buffer=sample;src.connect(gain);src.start();
    } catch { /* Missing audio support never prevents input. */ }
  }
  return {play, mute(){if(gain)gain.gain.value=0;}, close(){ctx?.close().catch(()=>{});ctx=sample=gain=null;}};
}
