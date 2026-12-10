/* Ненавязчивый автоматический параллакс фона с поддержкой reduced motion. */
(function(){
  'use strict';

  var root=document.getElementById('bgParallax');
  if(!root)return;

  var layers=Array.prototype.slice.call(root.querySelectorAll('.bg-layer'));
  if(!layers.length)return;

  var motionQuery=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
  var finePointer=window.matchMedia?window.matchMedia('(pointer: fine)'):{matches:false};
  var frame=0;
  var pointerTargetX=0;
  var pointerTargetY=0;
  var pointerX=0;
  var pointerY=0;

  function clearOffsets(){
    layers.forEach(function(layer){
      layer.style.removeProperty('--parallax-x');
      layer.style.removeProperty('--parallax-y');
    });
  }

  function animate(now){
    frame=0;
    if(document.visibilityState==='hidden'||motionQuery.matches)return;

    var seconds=now/1000;
    pointerX+=(pointerTargetX-pointerX)*0.025;
    pointerY+=(pointerTargetY-pointerY)*0.025;
    var driftX=Math.sin(seconds*0.105)*18+Math.sin(seconds*0.047+1.1)*9;
    var driftY=Math.cos(seconds*0.086)*12+Math.sin(seconds*0.039+0.7)*7;

    layers.forEach(function(layer){
      var depth=Math.max(0,Math.min(1.2,Number(layer.dataset.depth)||0.5));
      var x=(driftX+pointerX*12)*depth;
      var y=(driftY+pointerY*9)*depth;
      layer.style.setProperty('--parallax-x',x.toFixed(2)+'px');
      layer.style.setProperty('--parallax-y',y.toFixed(2)+'px');
    });

    frame=window.requestAnimationFrame(animate);
  }

  function stop(){
    if(frame){window.cancelAnimationFrame(frame);frame=0;}
  }

  function sync(){
    if(document.visibilityState==='hidden'||motionQuery.matches){
      stop();
      clearOffsets();
      return;
    }
    if(!frame)frame=window.requestAnimationFrame(animate);
  }

  function onPointerMove(event){
    if(!finePointer.matches||event.pointerType==='touch')return;
    pointerTargetX=(0.5-event.clientX/Math.max(1,window.innerWidth))*2;
    pointerTargetY=(0.5-event.clientY/Math.max(1,window.innerHeight))*2;
  }

  function resetPointer(){
    pointerTargetX=0;
    pointerTargetY=0;
  }

  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pointermove',onPointerMove,{passive:true});
  window.addEventListener('pointerleave',resetPointer,{passive:true});
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',sync);

  if(motionQuery.addEventListener)motionQuery.addEventListener('change',sync);
  else if(motionQuery.addListener)motionQuery.addListener(sync);

  sync();
})();
