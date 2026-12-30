import {readFileSync as read,writeFileSync,copyFileSync,mkdirSync} from 'node:fs'
import {build} from 'esbuild'
const data=f=>read(f).toString('base64')
const fonts=[['great-vibes',400,'Script'],['cormorant-garamond',600,'Classic'],['manrope',600,'Sans']]
const fontcss=fonts.map(([name,w,title])=>"@font-face{font-family:"+title+";src:url(data:font/woff2;base64,"+data('node_modules/@fontsource/'+name+'/files/'+name+'-latin-'+w+'-normal.woff2')+")}").join('')
const js=(await build({entryPoints:['src/app.js'],format:'iife',bundle:true,minify:true,write:false,define:{SCENE:JSON.stringify('data:image/png;base64,'+data('recife.png')),BOOM:JSON.stringify(data('boom.mp3'))}})).outputFiles[0].text
let licenses=['Wobble-LICENSE','node_modules/three/LICENSE',...fonts.map(([name])=>'node_modules/@fontsource/'+name+'/LICENSE')].map(f=>read(f,'utf8')).join('\n')
writeFileSync('index.html',read('template.html','utf8').replace('/*fonts*/',()=>fontcss).replace('/*app*/',()=>js.replaceAll('</script','<\\/script'))+'\n<!-- Wobble FX by dxu, Three.js, fonts\n'+licenses+'-->')
mkdirSync('docs',{recursive:true})
copyFileSync('index.html','docs/index.html')
copyFileSync('feliz-2027.jpg','docs/feliz-2027.jpg')
writeFileSync('docs/.nojekyll','')
