
const s=document.getElementById('detailSelect');
function sw(){document.querySelectorAll('.detail-pane').forEach(x=>x.classList.remove('active'));document.getElementById(s.value).classList.add('active');location.hash=s.value;}
s.onchange=sw; if(location.hash){const v=location.hash.slice(1);if([...s.options].some(o=>o.value===v)){s.value=v;sw();}}
