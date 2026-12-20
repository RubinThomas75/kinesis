const canvas = require('@napi-rs/canvas').createCanvas(1280,720);
const script = require('fs').readFileSync('/opt/cursor/artifacts/pendulum.html','utf8').split('<script>')[1].split('</script>')[0];
const draw = new Function('document','requestAnimationFrame',script+';return draw')({querySelector:()=>canvas},()=>{});
const fs = require('fs');
for(let i=0;i<480;i++){
 draw(i);
 let buf=canvas.data();
 for(let n=0;n<buf.length;)n+=fs.writeSync(1,buf,n,buf.length-n);
}
