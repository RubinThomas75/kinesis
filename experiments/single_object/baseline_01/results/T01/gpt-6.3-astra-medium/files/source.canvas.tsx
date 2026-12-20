import {useRef,useEffect} from 'cursor/canvas';
export default function Bounce(){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
 const c=ref.current!.getContext('2d')!;
 const ball=document.createElement('canvas'); ball.width=ball.height=70;
 const ctx=ball.getContext('2d')!, im=ctx.createImageData(70,70);
 for(let y=-35;y<35;y++)for(let x=-35;x<35;x++){
 const r=Math.hypot(x+14,y+17),i=((y+35)*70+x+35)*4;
 im.data[i]=97-.329*r-.012*r*r;im.data[i+1]=195-.534*r-.0165*r*r;im.data[i+2]=248-.23*r-.0085*r*r;im.data[i+3]=255*(34.3-Math.hypot(x,y));
 }ctx.putImageData(im,0,0);
 let id=0, start=performance.now(),paused=0;
 function draw(time:number){const frame=Math.round((time-start)*.06)%72; const y=156.5+Math.min(frame,72-frame)**2/3;
 c.fillStyle='rgb(6,14,21)'; c.fillRect(0,0,1280,720); c.fillStyle='rgb(83,102,122)'; c.beginPath(); c.roundRect(169,622,943,3,1.5); c.fill(); c.drawImage(ball,605,y-35.5);id=requestAnimationFrame(draw);}
 draw(start);const toggle=()=>{if(paused){start+=performance.now()-paused; paused=0;id=requestAnimationFrame(draw)}else{paused=performance.now();cancelAnimationFrame(id)}};
 const el=ref.current!;el.onclick=toggle;return ()=>{cancelAnimationFrame(id);el.onclick=null};
 },[]);
 return <main style={{display:'grid',placeItems:'center',height:'100dvh',background:'rgb(6,14,21)'}}><canvas title="Click to pause or resume" ref={ref} width={1280} height={720} style={{width:'min(100%,177.778dvh)',display:'block',cursor:'pointer'}} /></main>
}