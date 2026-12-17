import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
const file=p=>fileURLToPath(new URL(p,import.meta.url));
const text=p=>readFileSync(file(p),'utf8');
const bundle=await build({root:file('.'),configFile:false,build:{write:false,lib:{entry:file('src/scene.js'),name:'CreekBay',formats:['iife']},minify:true}});
const chunks=[bundle].flat().flatMap(b=>b.output);
if(chunks.length!==1||chunks[0].type!=='chunk')throw Error('需要一个独立入口');
const html=text('src/app.html')
 .replace('<head>',()=>'<head>\n<!-- Three.js\n'+text('THREE-LICENSE.txt')+'-->')
 .replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+text('src/style.css')+'</style>')
 .replace('<script type="module" src="./scene.js"></script>',()=>'<script>'+chunks[0].code.replace(/<\/script/gi,'<\\/script')+'</script>');
if(html.includes('src="./scene.js"')||!html.includes('data-slot="story"'))throw Error('打包失败');
writeFileSync(file('index.html'),html);
