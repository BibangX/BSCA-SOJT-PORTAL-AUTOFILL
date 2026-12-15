const source=new URL('./templates/parent-consent.pdf',import.meta.url);
const fields=[
 ['student_full_name','Student’s full name',241,280,237],
 ['academic_year','School year',262,294,109],
 ['guardian_name','Parent or legal guardian’s full name',66,231,188],
 ['address','Parent or guardian’s residence',69,245,207],
 ['city','City at the top of the affidavit',94,166,91],
 ['date','Signing date',447,576,90],
 ['place','Signing location',57,590,90],
 ['id','Government ID number',305,674,85],
 ['issued','ID issued at',269,696,121],
 ['when','ID issue date',268,717,126]
];
export async function fill(bytes,data){
 const {PDFDocument,StandardFonts}=await import('./vendor/consent-pdf.js');
 const doc=await PDFDocument.load(bytes),page=doc.getPage(0),font=await doc.embedFont(StandardFonts.Helvetica);
 for(const [k,label,x,y,w] of [...fields,['guardian_name','Printed guardian name',229,625,153]]){
  const text=data[k]?.trim().normalize('NFC');if(!text)continue;
  let width;try{width=font.widthOfTextAtSize(text,1)}catch{throw Error(label+': unsupported character. Use the blank PDF to preserve the correct spelling.')}
  const size=Math.min(10,(w-3)/width);
  if(size<7)throw Error(label+' is too long for the line. Use the blank PDF if needed.');
  page.drawText(text,{x:x+(w-width*size)/2,y:1009-y,font,size});
 }
 return doc.save();
}
export function mountConsent(panel,getValues){
 const add=(parent,tag,text)=>{const e=document.createElement(tag);e.textContent=text;parent.append(e);return e};
 add(panel,'h4','Parent or guardian consent');
 add(panel,'p','Complete the official OSDS form, review it, then print for signing and notarization. The waiver is separate.');
 const open=add(panel,'button','Prefill consent form →');open.className='resource-action';open.type='button';
 const form=add(panel,'form','');form.className='autofill-editor';form.hidden=true;form.autocomplete='off';
 const inputs={};
 fields.forEach(([k,label],i)=>{
  if(i===4)add(form,'p','Optional • Leave uncertain details blank. ID details stay in this form until you close the level or clear it. They appear in the PDF if entered.');
  const l=add(form,'label',label);l.style.display='block';
  const input=inputs[k]=add(l,'input','');input.type='text';input.required=i<4;input.maxLength=160;input.style.cssText='display:block;width:100%;box-sizing:border-box;padding:.55rem;margin:.25rem 0 .75rem';
 });
 const preview=add(form,'button','Review PDF');preview.className='resource-action';
 const clear=add(form,'button','Clear form');clear.type='button';clear.className='resource-action secondary';
 const msg=add(panel,'p','');msg.setAttribute('role','status');
 const result=add(panel,'div','');
 const blank=add(panel,'a','Open blank consent PDF');blank.href=source;blank.target='_blank';blank.rel='noopener';
 let url,version=0;
 function reset(){version++;if(url)URL.revokeObjectURL(url);result.replaceChildren();msg.textContent=''}
 form.oninput=reset;
 clear.onclick=()=>{reset();form.reset()};
 open.onclick=async()=>{
  form.hidden=!form.hidden;open.textContent=form.hidden?'Prefill consent form →':'Hide consent fields';
  if(form.hidden){reset();return}
  try{const v=await getValues();for(const k of ['student_full_name','academic_year','guardian_name'])inputs[k].value ||= v[k]||''}catch{msg.textContent='Enter your details manually.'}
 };
 document.getElementById('level-dialog')?.addEventListener('close',()=>{clear.click();form.hidden=true;open.textContent='Prefill consent form →'});
 form.onsubmit=async e=>{
  e.preventDefault();reset();const n=version;preview.disabled=true;
  try{
   const data=Object.fromEntries(Object.entries(inputs).map(([k,i])=>[k,i.value.trim()]));
   if(fields.slice(0,4).some(([k])=>!data[k]))throw Error('Complete the first four fields.');
   const response=await fetch(source);if(!response.ok)throw Error('Cannot load consent PDF. Check your connection.');
   const bytes=await fill(await response.arrayBuffer(),data);
   let name='Parent-or-guardian-consent.pdf';
   try{const {documentFilename}=await import('./document-names.js');name=documentFilename('parent-or-guardian-consent',{...await getValues(),student_full_name:data.student_full_name},'pdf')}catch{}
   if(version!==n)return;
   url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
   const frame=add(result,'iframe','');frame.title='Consent preview';frame.src=url;frame.style.cssText='width:100%;height:55vh;border:0';
   const link=add(result,'a','Open preview in new tab');link.href=url;link.target='_blank';link.rel='noopener';
   add(result,'p','Check the names, dates and address. Print at original size (8.5 × 14 inches). Submit the signed, notarized copy only.');
   const save=add(result,'a','Download consent PDF');save.download=name;save.href=url;save.className='resource-action';
  }catch(err){if(n===version)msg.textContent=err.message}finally{preview.disabled=false}
 };
}
