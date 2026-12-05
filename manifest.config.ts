import {defineManifest} from '@crxjs/vite-plugin';
import pkg from './package.json' with { type: 'json' };
const storeBuild=process.env.VITE_GENOVA_STORE_BUILD==='1';
export default defineManifest({
 manifest_version:3,name:'GenovaAI - Study Workspace',version:pkg.version,
 description:'Review permitted study material with your own AI provider and private study sessions.',
 icons:{48:'public/logo.png'},
 permissions:['contextMenus','storage','activeTab','scripting','sidePanel'],
 host_permissions:storeBuild?['https://genova.genfity.my.id/*']:['https://genova.genfity.my.id/*','http://localhost:8090/*','http://127.0.0.1:8090/*'],
 background:{service_worker:'src/background/index.ts',type:'module'},
 commands:{'capture-study-image':{suggested_key:{default:'Ctrl+Shift+Y',mac:'Command+Shift+Y'},description:'Capture current browser tab for study review'}},
 side_panel:{default_path:'src/options/index.html'},
 options_page:'src/options/index.html',
 action:{default_icon:{48:'public/logo.png'},default_title:'Open GenovaAI study workspace'}
});
