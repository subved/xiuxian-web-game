import {Container,Sprite,Texture,WebGLRenderer} from 'pixi.js';
import type {Frame} from './model';

// A second display list on the same renderer and canvas. Pooled sprites are
// reused even when a spell adds particles or a fallen unit leaves the stage.
export function ensemble(renderer:WebGLRenderer){
  const layer=new Container(),sprites:Sprite[]=[];
  const textures=new Map<HTMLCanvasElement,Texture>();
  let bytes=0,key='';
  function release(){
    for(const s of sprites){s.texture=Texture.EMPTY;s.visible=false}
    for(const tex of textures.values())tex.destroy(true);
    textures.clear();key='';bytes=0;
  }
  function draw(f:Frame){
    const {w,h,density=1,party}=f;
    if(!party)return;
    const size=[w,h,density,!!f.settings.dots].join('/');
    if(size!==key){release();renderer.resize(w,h,density);key=size}
    const sx=w/720,sy=h/360;
    for(let i=0;i<party.length;i++){
      const item=party[i]!;
      let s=sprites[i];
      if(!s){s=new Sprite();s.anchor.set(.5);sprites.push(s);layer.addChild(s)}
      const img=item.image;
      let tex=textures.get(img);
      if(!tex){
        tex=Texture.from(img,true);
        if(item.pixel)tex.source.scaleMode='nearest';
        textures.set(img,tex);bytes+=img.width*img.height*4;
      }
      s.visible=true;s.texture=tex;
      if(item.pixel){
        const px=Math.round(item.w*sx*density),half=px/2;
        s.position.set((Math.round(item.x*sx*density-half)+half)/density,
          (Math.round(item.y*sy*density-half)+half)/density);
        s.scale.set(px/density/img.width);
      }else{
        s.position.set(item.x*sx,item.y*sy);
        s.scale.set(item.w*sx/img.width,item.h*sy/img.height);
      }
      s.rotation=item.angle;s.alpha=item.alpha;
    }
    for(let i=party.length;i<sprites.length;i++)sprites[i]!.visible=false;
    renderer.render(layer);
  }
  return {draw,release,bytes:()=>bytes,destroy(){release();layer.destroy({children:true});sprites.length=0}};
}
