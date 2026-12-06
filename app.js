
'use strict';
const el=id=>document.getElementById(id);
const esc=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const show=html=>{el('result').innerHTML=html;};
const fail=error=>show('<p role="alert" class="error">'+esc(error.message)+'</p>');
function cards(items) {
  return '<div class="cards">'+items.map(([k,v])=>'<div><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>').join('')+'</div>';
}
function table(headers,rows,empty) {
  if(!rows.length) return '<p>'+esc(empty)+'</p>';
  return '<div class="scroll"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+
    '</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function recall(key,fallback) {
  try {const data=localStorage.getItem(key);if(data!==null)return JSON.parse(data);}
  catch(error) {}
  return structuredClone(fallback);
}
function remember(key,data) {
  try {localStorage.setItem(key,JSON.stringify(data));}
  catch(error) {}
}
function download(name,text,type) {
  const url=URL.createObjectURL(new Blob([text],{type}));
  const link=document.createElement('a');
  link.href=url;link.download=name;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

const sample = [
  { title:'Stale access review', asset:'Demo billing portal', severity:'Medium', evidence:'Quarterly review log has no sign-off.', impact:'Access can remain open after role changes.', fix:'Assign an owner and track sign-offs.', status:'Open' },
  { title:'Incomplete logging coverage', asset:'Demo gateway', severity:'Low', evidence:'Sample event export lacks a source identifier.', impact:'Analysts may have trouble attributing events.', fix:'Include consistent source identifiers.', status:'In review' }
];
const key = 'findings-studio-v1';
const fields = ['title','asset','severity','evidence','impact','fix'];
const statuses = ['Open','In review','Resolved'];
let findings = recall(key, sample);
function render() {
  show(cards([['Open',findings.filter(f=>f.status==='Open').length],['In review',findings.filter(f=>f.status==='In review').length],['Resolved',findings.filter(f=>f.status==='Resolved').length]]) +
    findings.map((f,i)=> '<article><h3>'+esc(f.title)+'</h3><p>'+esc(f.asset)+' · '+esc(f.severity)+'</p><dl><dt>Evidence</dt><dd>'+esc(f.evidence)+'</dd><dt>Impact</dt><dd>'+esc(f.impact)+'</dd><dt>Remediation</dt><dd>'+esc(f.fix)+'</dd></dl><label>Status <select data-index="'+i+'">'+statuses.map(s=>'<option'+(s===f.status?' selected':'')+'>'+s+'</option>').join('')+'</select></label></article>').join(''));
  for (const select of el('result').querySelectorAll('select')) select.onchange = () => {
    findings[Number(select.dataset.index)].status = select.value;
    remember(key, findings); render();
  };
}
el('form').onsubmit = event => {
  event.preventDefault();
  const values = Object.fromEntries(fields.map(k=>[k,el(k).value.trim()]));
  if (Object.values(values).some(v=>!v)) return;
  findings.push({...values,status:'Open'}); remember(key,findings); event.target.reset(); render();
};
el('reset').onclick = () => { findings=structuredClone(sample); remember(key,findings); render(); };
el('download').onclick = () => {
  const literal = value => value.replace(/[\\`*_<>\[\]#]/g, '\\$&').replace(/[\r\n]+/g, ' ');
  const lines = findings.flatMap(f=>[
    '## '+literal(f.title), '', '- Asset: '+literal(f.asset), '- Severity: '+literal(f.severity),
    '- Status: '+literal(f.status), '- Evidence: '+literal(f.evidence), '- Impact: '+literal(f.impact),
    '- Remediation: '+literal(f.fix),''
  ]);
  download('assessment-findings.md', ['# Assessment Findings','','Findings: '+findings.length,'Resolved: '+findings.filter(f=>f.status==='Resolved').length,'',...lines].join('\n'), 'text/markdown');
};
render();
