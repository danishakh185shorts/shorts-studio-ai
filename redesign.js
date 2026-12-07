$('homeLink').onclick=()=>{go('create');sourceMode(true);$('sourceLink').focus()};$('homeUpload').onclick=()=>{go('create');sourceMode(false);$('file').click()};
const syncPreview=()=>{$('previewEmpty').hidden=!$('preview').hidden};new MutationObserver(syncPreview).observe($('preview'),{attributes:true,attributeFilter:['hidden']});syncPreview();
const syncProcessing=()=>{$('processing').hidden=!busy;};new MutationObserver(syncProcessing).observe($('renderClip'),{attributes:true,attributeFilter:['disabled']});syncProcessing();
const notice=document.createElement('p');notice.className='notice';notice.setAttribute('role','status');$('renderClip').after(notice);
new MutationObserver(()=>{const msg=$('status').textContent;notice.textContent=/error|failed|select a playable|smaller than|timed out/i.test(msg)?msg.split('\n')[0]:'';}).observe($('status'),{childList:true,characterData:true,subtree:true});
