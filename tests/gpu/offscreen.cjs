'use strict';
const {createCanvas,loadImage,Path2D,Image,ImageData}=require('@napi-rs/canvas');
const {createWebGLRenderingContext}=require('node-gles-webgl2');
const art=require('../../landscape.js').YunScenery;
const W=720,H=360;
const context=createWebGLRenderingContext({width:W,height:H,majorVersion:3});
const Canvas=createCanvas(1,1).constructor;
const texture=context.texImage2D.bind(context);
function makeSurface(){
  const canvas=createCanvas(W,H),get=canvas.getContext.bind(canvas);
  Object.assign(canvas,{style:{},setAttribute(){},addEventListener(){},removeEventListener(){},remove(){},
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
module.exports={context,art,W,H,loadImage};
