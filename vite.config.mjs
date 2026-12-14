import {readFile} from 'node:fs/promises';
import {trialPage,trialBundle} from './scripts/trial.mjs';
import {defineConfig} from 'vite';
import {compile,entries} from './scripts/bundles.mjs';
export default defineConfig({
  base:'./',
  plugins:[{
    name:'yunxiu-classic-dev',
    configureServer(server){
      server.middlewares.use(async (req,res,next)=>{
        const file=req.url?.split('?')[0];
        if(file?.startsWith('/pixi/')){
          try{
            if(file==='/pixi/'||file==='/pixi/index.html'){
              res.setHeader('Content-Type','text/html; charset=utf-8');
              return res.end(await trialPage(await readFile('index.html','utf8')));
            }
            if(file==='/pixi/trial.css'){
              res.setHeader('Content-Type','text/css; charset=utf-8');
              return res.end(await readFile('src/pixi/trial.css'));
            }
            if(file==='/pixi/engine.js'||file==='/pixi/trial.js'){
              res.setHeader('Content-Type','text/javascript; charset=utf-8');
              return res.end(await trialBundle(file.slice(6,-3)));
            }
          }catch(error){return next(error)}
        }
        if(!file?.endsWith('.js'))return next();
        const name=file.slice(1,-3);
        if(!entries.includes(name))return next();
        try{
          res.setHeader('Content-Type','text/javascript; charset=utf-8');
          res.end(await compile(name));
        }catch(error){next(error)}
      });
    },
    transformIndexHtml(html){return html.replace('data-lab="off"','data-lab="on"')}
  }]
});
