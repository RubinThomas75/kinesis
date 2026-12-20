const { createCanvas } = require('@napi-rs/canvas');
const { readFileSync,writeSync } = require('fs');
const surface = createCanvas(1280,720);
const document = {querySelector:()=>surface};
const window = {devicePixelRatio:1};
surface.clientWidth=1280;
const requestAnimationFrame = ()=>{};
const drawFrame = eval(readFileSync('/opt/cursor/artifacts/pendulum.html','utf8').split('<script>')[1].split('</script>')[0]+'\ndraw');
for(let i=0;i<480;i++){
  drawFrame(i/60);
  const bytes=surface.data();
  for(let offset=0;offset<bytes.length;) offset+=writeSync(1,bytes,offset);
}
