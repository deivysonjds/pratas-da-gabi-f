'use client';
import {useState,useEffect,useRef,type InputHTMLAttributes} from 'react';
import {CalendarDays} from 'lucide-react';
import {displayDate} from '@/utils/dates';
type Props=Omit<InputHTMLAttributes<HTMLInputElement>,'value'|'onChange'|'type'> & {value:string;onChange:(e:{target:{value:string}})=>void};
export function DateInput({value,onChange,min,max,...props}:Props){
 const [draft,setDraft]=useState(value?displayDate(value):'');
 const textRef=useRef<HTMLInputElement>(null);
 useEffect(()=>{setDraft(value?displayDate(value):'');textRef.current?.setCustomValidity('');},[value]);
 const commit=(iso:string)=>{setDraft(iso?displayDate(iso):'');textRef.current?.setCustomValidity('');onChange({target:{value:iso}});};
 return <span className="relative block min-w-0">
  <input {...props} ref={textRef} type="text" inputMode="numeric" placeholder="dd-mm-aaaa" className={`${props.className||'border rounded p-2 w-full'} !pr-10`} value={draft} onChange={e=>{
   const digits=e.target.value.replace(/\D/g,'').slice(0,8);
   const text=[digits.slice(0,2),digits.slice(2,4),digits.slice(4)].filter(Boolean).join('-');setDraft(text);
   const iso=text.split('-').reverse().join('-');
   const valid=digits.length===8&&!Number.isNaN(Date.parse(iso))&&new Date(iso).toISOString().slice(0,10)===iso&&(!min||iso>=min)&&(!max||iso<=max);
   e.target.setCustomValidity(!digits&&!props.required?'':valid?'':'Informe uma data válida (dd-mm-aaaa).');
   if(valid||!digits)onChange({target:{value:valid?iso:''}});
  }} onBlur={e=>{if(e.currentTarget.validationMessage){setDraft(value?displayDate(value):'');e.currentTarget.setCustomValidity('');}props.onBlur?.(e);}}/>
  <span className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-8 flex items-center justify-center text-gray-600">
   <CalendarDays size={19} aria-hidden="true"/>
   <input type="date" aria-label="Abrir calendário" title="Abrir calendário" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:h-full" style={{colorScheme:'light'}} value={value||''} min={min} max={max} disabled={props.disabled||props.readOnly} onClick={e=>{try{e.currentTarget.showPicker?.();}catch{/* native picker fallback */}}} onChange={e=>commit(e.target.value)}/>
  </span>
 </span>;
}
