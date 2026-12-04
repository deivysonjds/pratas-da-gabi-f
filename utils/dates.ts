export const today = () => new Intl.DateTimeFormat('en-CA',{timeZone:'America/Recife',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export const dateKey = (value?: string | null) => !value ? '' : value.length === 10 ? value : new Intl.DateTimeFormat('en-CA',{timeZone:'America/Recife',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
export const displayDate = (value?: string | null) => dateKey(value).split('-').reverse().join('-') || '—';
