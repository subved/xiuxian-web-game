import {Container,Sprite,Texture,WebGLRenderer} from 'pixi.js';
import {W,H,type Item,type Painter} from './scene';

export async function gpuPainter(initial:Item[]):Promise<Painter>{
  const canvas=document.createElement('canvas');
  const renderer=new WebGLRenderer();
  const stage=new Container();
  const textures=new Map<HTMLCanvasElement,Texture>();
  let lost=false;
  canvas.addEventListener('webglcontextlost',()=>{lost=true});
  const destroy=()=>{
    stage.destroy({children:true});
    for(const texture of textures.values())texture.destroy(true);
    textures.clear();
    try{renderer.destroy()}catch{/* A lost context may not finish initialization. */}
    canvas.remove();
  };
  try{
    await renderer.init({canvas,width:W,height:H,resolution:1,preferWebGLVersion:2,antialias:false,backgroundAlpha:1});
    const sprites=initial.map(o=>{
      let texture=textures.get(o.image);
      if(!texture){texture=Texture.from(o.image,true);textures.set(o.image,texture)}
      const sprite=new Sprite(texture);
      sprite.anchor.set(.5);stage.addChild(sprite);return sprite;
    });
    return {canvas,draw(items){
      if(lost||renderer.gl.isContextLost())throw new Error('WebGL 连接中断');
      for(let i=0;i<items.length;i++){
        const o=items[i]!,sprite=sprites[i]!;
        sprite.position.set(o.x,o.y);sprite.rotation=o.angle;sprite.scale.set(o.scale);sprite.alpha=o.alpha;
      }
      renderer.render(stage);
    },destroy};
  }catch(error){destroy();throw error}
}
