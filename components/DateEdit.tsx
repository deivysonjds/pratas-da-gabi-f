 'use client';
import {DateInput} from '@/components/DateInput';
import {useState} from 'react';
import {dateKey,displayDate} from '@/utils/dates';
export function DateEdit({label,value,onSave}:{label:string;value?:string|null;onSave:(v:string)=>Promise<void>}){const [open,setOpen]=useState(false),[draft,setDraft]=useState(''),[busy,setBusy]=useState(false);return <div className="space-y-1"><div>{label}: {displayDate(value)} <button type="button" className="text-blue-700" onClick={()=>{setDraft(dateKey(value));setOpen(!open)}}>Editar</button></div>{open&&<div className="flex flex-wrap gap-2"><DateInput aria-label={label}  value={draft} onChange={e=>setDraft(e.target.value)}/><button type="button" disabled={busy} onClick={async()=>{setBusy(true);try{await onSave(draft);setOpen(false)}finally{setBusy(false)}}}>Salvar</button><button type="button" onClick={()=>setOpen(false)}>Cancelar</button></div>}</div>}
