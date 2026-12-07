
const el=id=>document.getElementById(id);let ff=null, generation=0, busy=false, ready=false, urls=[], resultURL=null;
const state=t=>el('engineState').textContent=t;
const log=t=>el('status').textContent=t;
function controls(){el('loadEngine').disabled=busy||ready;el('renderClip').disabled=busy;el('cancelEngine').disabled=!busy&&!ready;}
function reset(){generation++;if(ff)ff.terminate();ff=null;for(const u of urls)URL.revokeObjectURL(u);urls=[];ready=false;busy=false;controls();state('Engine stopped. Load again to continue.');}
el('cancelEngine').onclick=reset;
async function blob(url,type,g){const r=await fetch(url);if(!r.ok)throw Error('Engine download HTTP '+r.status);const b=await r.blob();if(g!==generation)throw Error('Cancelled');const u=URL.createObjectURL(new Blob([b],{type}));urls.push(u);return u;}
el('loadEngine').onclick=async()=>{const g=++generation;busy=true;controls();state('Downloading browser engine (approximately 32 MB)…');const timer=setTimeout(()=>{if(g===generation&&!ready){reset();state('Engine load timed out');log('Engine did not initialize within 180 seconds. Check the browser console for errors.');}},180000);try{
const base='https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.15/dist/esm';
const core='https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm';
const {FFmpeg}=await import(base+'/index.js');if(g!==generation)return;
ff=new FFmpeg();state('Preparing worker script…');
if(location.protocol==='file:')throw Error('Open the GitHub Pages website, not the local HTML file.');
const worker=new URL('./studio-worker.js',location.href).href;state('Downloading engine files…');
const coreURL=await blob(core+'/ffmpeg-core.js','text/javascript',g);const wasmURL=await blob(core+'/ffmpeg-core.wasm','application/wasm',g);
ff.on('progress',({progress})=>{if(ff&&busy)el('renderProgress').value=Math.max(0,Math.min(99,progress*100));});
state('Initializing browser worker…');await ff.load({classWorkerURL:worker,coreURL,wasmURL});if(g!==generation)return;ready=true;state('Browser engine connected · single-thread mode');log('Engine loaded. Select local video and generate a test Short.');
}catch(e){if(g!==generation)return;reset();state('Engine failed to load');log('Engine load error: '+e.message+'\nThe browser or network may block CDN modules or workers from local files. Do not change company security settings.');}finally{clearTimeout(timer);if(g===generation){busy=false;controls();}}};
async function render(){const f=el('file').files[0], start=Number(el('startTime').value),duration=Number(el('duration').value),w=Number(el('resolution').value),h=w*16/9;
if(!f||!Number.isFinite(start)||start<0||!Number.isFinite(duration)||duration<5||duration>60||start+duration>el('preview').duration+0.05||!Number.isFinite(el('preview').duration)){log('Select a playable video and a valid 5–60 second range within its duration.');return;}
if(f.size>150*1024*1024){log('For this experimental build use a source smaller than 150 MB.');return;}
if(!ready){await el('loadEngine').onclick();if(!ready)return;}const g=generation;busy=true;controls();el('renderProgress').value=0;el('downloadClip').hidden=true;el('resultVideo').hidden=true;state('Rendering locally…');let tail='';const engine=ff;const onLog=({message})=>{tail=message;};engine.on('log',onLog);
try{await engine.writeFile('input.video',new Uint8Array(await f.arrayBuffer()));const layout=el('layout').value;let filter;
if(layout==='Blurred background')filter=`[0:v]split=2[b][f];[b]scale=180:320:force_original_aspect_ratio=increase,crop=180:320,boxblur=10:2,scale=${w}:${h}[bg];[f]scale=${w}:${h}:force_original_aspect_ratio=decrease:force_divisible_by=2[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1[v]`;
else if(layout==='Center crop')filter=`[0:v]scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},setsar=1[v]`;
else filter=`[0:v]scale=${w}:${h}:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2,setsar=1[v]`;
const args=['-ss',String(start),'-i','input.video'];const text=el('overlayText').value.trim();if(text){await engine.writeFile('caption.png',await overlayPNG(w,h,text));args.push('-i','caption.png');filter=filter.replace(/\[v\]$/,'[base]')+';[base][1:v]overlay=0:0[v]';}args.push('-t',String(duration),'-filter_complex',filter,'-map','[v]');if(el('audio').value==='Muted')args.push('-an');else args.push('-map','0:a:0?','-c:a','aac','-b:a','128k');args.push('-r','30','-c:v','libx264','-preset','ultrafast','-crf','23','-pix_fmt','yuv420p','-threads','1','-movflags','+faststart','output.mp4');log('Rendering one clip. Keep this tab open.');const code=await engine.exec(args);if(g!==generation)return;if(code!==0)throw Error('FFmpeg exit '+code+': '+tail);const data=await engine.readFile('output.mp4');if(g!==generation)return;if(resultURL)URL.revokeObjectURL(resultURL);resultURL=URL.createObjectURL(new Blob([data],{type:'video/mp4'}));el('resultVideo').src=resultURL;el('resultVideo').hidden=false;el('downloadClip').href=resultURL;el('downloadClip').hidden=false;el('renderProgress').value=100;state('Render complete');log('Your Short is ready! Review before sharing. Review the text and campaign requirements before posting.');el('postOutput').value=el('caption').value;go('projects');
}catch(e){if(g===generation){state('Rendering failed');log(String(e.message||e)+'\n'+tail);}}finally{if(g===generation){engine.off('log',onLog);for(const n of ['input.video','output.mp4','caption.png'])try{await engine.deleteFile(n)}catch{}busy=false;controls();}}};

el('renderClip').onclick=render;controls();