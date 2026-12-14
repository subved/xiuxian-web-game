import {defineConfig} from 'vite';
import {compile,entries} from './scripts/bundles.mjs';
export default defineConfig({
  base:'./',
  plugins:[{
    name:'yunxiu-classic-dev',
    configureServer(server){
      server.middlewares.use(async (req,res,next)=>{
        const file=req.url?.split('?')[0];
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
