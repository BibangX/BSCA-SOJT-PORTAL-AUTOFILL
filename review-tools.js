import {institution} from './institution-config.js';
export const official=k=>/^(dean|chairperson|coordinator)_/.test(k);
const titled=/^(?:(?:asst|assoc)\.?\s+)?(?:atty|mr|mrs|ms|dr|prof|instr)\.?\s+/i;
export function applyOfficials(t,v,m){
 if(institution.reviewed!==true)throw Error('The coordinator must confirm the current university details first. Use the blank template if instructed.');
 for(const key of t.fields.filter(official)){
 const value=institution[key]?.trim();
 if(!value||value.includes('{')||(m.fields[key].options&&!m.fields[key].options.includes(value))||(key.endsWith('_name')&&titled.test(value)))throw Error('The coordinator must check '+m.fields[key].label+'.');
 v[key]=value;
 }
 if(t.id!=='waiver'&&titled.test(v.recipient_name||'')&&titled.test(v.recipient_name.replace(titled,'')))throw Error('Remove the repeated title from the representative’s name.');
}
export function attachPreview(host,blob){
 const url=URL.createObjectURL(blob),frame=document.createElement('iframe'),link=document.createElement('a');
 frame.title='Generated PDF preview';frame.src=url;frame.style.cssText='width:100%;height:55vh;border:1px solid #d5bc89';
 link.href=url;link.target='_blank';link.rel='noopener';link.textContent='Open full PDF preview in a new tab';
 host.append(link,frame);return ()=>URL.revokeObjectURL(url);
}
