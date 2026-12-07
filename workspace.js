const inline=$('inlineResults'), projectPage=$('projects'), resultNodes=[$('batchResults'),$('resultSummary')];
const originalGo=go;go=function(page){if(page==='projects'){resultNodes.forEach(n=>projectPage.append(n));}else if(page==='create'&&batchRoot.children.length){resultNodes.forEach(n=>inline.append(n));inline.hidden=false;}originalGo(page);$('moreNav').setAttribute('aria-expanded','false');document.body.classList.remove('more-open');};
function showInlineResults(){resultNodes.forEach(n=>inline.append(n));inline.hidden=false;requestAnimationFrame(()=>inline.scrollIntoView({block:'start',behavior:'auto'}));}
$('moreNav').onclick=()=>{const open=document.body.classList.toggle('more-open');$('moreNav').setAttribute('aria-expanded',String(open));};
const overlay=$('processOverlay');function modalSync(){overlay.hidden=$('processing').hidden;document.body.classList.toggle('processing-open',!overlay.hidden);document.querySelector('.shell').inert=!overlay.hidden;document.querySelector('header').inert=!overlay.hidden;if(!overlay.hidden)$('cancelEngine').focus();}new MutationObserver(modalSync).observe($('processing'),{attributes:true,attributeFilter:['hidden']});modalSync();
// Keep completed clips visible after a cancelled batch.
$('cancelEngine').addEventListener('click',()=>{if(batchRoot.children.length)showInlineResults();});
