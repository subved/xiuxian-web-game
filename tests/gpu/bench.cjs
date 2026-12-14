'use strict';
// Optional Node rendering check. SwiftShader runs on the CPU. Do not interpret
// this as a browser FPS measurement or as evidence about any phone's GPU.
const assert=require('node:assert/strict'),path=require('node:path');
const {createCanvas,loadImage,Path2D,Image,ImageData}=require('@napi-rs/canvas');
const {createWebGLRenderingContext}=require('node-gles-webgl2');
const art=require('../../landscape.js').YunScenery;
const {prepare,canvasPainter,W,H}=require('../../build/bench/scene.js');
const context=createWebGLRenderingContext({width:W,height:H,majorVersion:3});
const Canvas=createCanvas(1,1).constructor;
const texture=context.texImage2D.bind(context);
function makeSurface(){
  const canvas=createCanvas(W,H),get=canvas.getContext.bind(canvas);
  Object.assign(canvas,{style:{},addEventListener(){},removeEventListener(){},remove(){},
    getContext(kind,opts){
      if(kind==='webgl2'){context.canvas=canvas;return context}
      if(kind==='webgl')return null;
      return get(kind,opts);
    }});
  return canvas;
}
// ANGLE accepts numeric pixel data. Bridge the DOM-specific canvas upload.
Object.defineProperty(context,'texImage2D',{value:(...args)=>{
  const input=args[args.length-1];
  if(input instanceof Canvas){
    const rgba=input.getContext('2d').getImageData(0,0,input.width,input.height).data;
    args[args.length-1]=new Uint8Array(rgba.buffer,rgba.byteOffset,rgba.byteLength);
  }
  return texture(...args);
}});
Object.assign(globalThis,{HTMLCanvasElement:Canvas,HTMLImageElement:Image,Path2D,Image,ImageData,
  WebGLRenderingContext:class {},WebGL2RenderingContext:context.constructor,
  CanvasRenderingContext2D:createCanvas(1,1).getContext('2d').constructor,
  document:{body:{contains:()=>true},createElement:makeSurface,addEventListener(){},removeEventListener(){},baseURI:'http://localhost/'},
  window:{addEventListener(){},removeEventListener(){},devicePixelRatio:1},
  addEventListener(){},removeEventListener(){},requestAnimationFrame:()=>0,cancelAnimationFrame(){}});
const {gpuPainter}=require('../../build/bench/pixi.js');
async function main(){
  const sheet=await loadImage(path.join(__dirname,'../../art/wilds.webp'));
  const scene=prepare(art,sheet),paint=canvasPainter();
  console.log(context.getParameter(context.RENDERER));
  const count=Number(process.argv[2]||48);
  const frame=scene(count),gpu=await gpuPainter(frame(0));
  const ctx=paint.canvas.getContext('2d');
  const gpuPixels=new Uint8Array(W*H*4);
  {
    const simulate=scene(count),input=simulate(181);
    paint.draw(input);gpu.draw(input);
    const flat=ctx.getImageData(0,0,W,H).data;
    context.readPixels(0,0,W,H,context.RGBA,context.UNSIGNED_BYTE,gpuPixels);
    assert.equal(context.getError(),context.NO_ERROR);
    let diff=0;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let c=0;c<3;c++)
      diff+=Math.abs(flat[(y*W+x)*4+c]-gpuPixels[((H-y-1)*W+x)*4+c]);
    const error=diff/(W*H*3);
    console.log('Mean RGB deviation',error.toFixed(3));
    assert.ok(error<5,'renderers disagree');
    const measure=p=>{
      const laps=[];
      for(let i=0;i<65;i++){
        const frame=simulate(i*1000/60);
        const t=performance.now();
        p.draw(frame);
        if(p===gpu)context.finish();else ctx.getImageData(0,0,1,1);
        if(i>=5)laps.push(performance.now()-t);
      }
      return laps;
    };
    const a=measure(paint),b=measure(gpu);
    b.push(...measure(gpu));a.push(...measure(paint));
    const stats=values=>{
      values.sort((x,y)=>x-y);
      return {median:+values[59].toFixed(3),p95:+values[113].toFixed(3)};
    };
    console.log({particles:count,msPerDraw:{skia:stats(a),pixiSwiftShader:stats(b)}});
  }
  gpu.destroy();paint.destroy();
}
main().catch(e=>{console.error(e);process.exitCode=1});
