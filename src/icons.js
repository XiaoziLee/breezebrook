// Small painted tool illustrations. The corresponding models are generated independently.
export const symbol=id=>'<svg aria-hidden="true"><use href="#i-'+id+'"/></svg>';
const artwork={
 hill:'<path fill="#548254" d="M1 26q8-6 11-16 5-9 11 1l15 17-18 9-17-6Z"/><path fill="#a6c960" d="M6 23Q21 7 26 12q3 3 7 11l6 5-19 6-17-6Z"/><path fill="#719444" d="M2 24q8-7 13 0l4 3q4-9 10-12l-6 13-7 3Z"/><path d="m6 27 13 4 14-5M19 23V5m-5 6 5-6 5 6" fill="none" stroke="#fdf3bd" stroke-width="2.3"/>',
 select:'<path fill="#ffeecc" stroke="#715641" stroke-width="2" d="M9 5l23 17-10 2 5 11-5 2-6-11-7 7Z"/>',
 house:'<path fill="#bf895c" d="m5 19 19-2 12 3v13l-21 3-10-4Z"/><path fill="#ffe1a0" d="M15 35V20L25 9l11 11v13Z"/><path fill="#a4492b" d="m8 7 19-2 12 15-3 2L25 10 15 23 2 19Z"/><path fill="#ef8550" d="m10 6 16-1-12 16-13-3Z"/><path fill="#665144" d="M22 35v-9q3-5 6 0v8Zm-15-5v-7h5v8Z"/><circle cx="25" cy="18" r="2.5" fill="#6b5440"/>',
 tower:'<path fill="#ddba82" d="M10 16h20v17q-10 6-20 0Z"/><path fill="#fbe0ad" d="M10 14h12v22q-7 0-12-3Z"/><path fill="#5b7887" d="m5 17 15-15 15 15q-12 5-30 0Z"/><path fill="#354d63" d="m20 2 15 15-13 2Z"/><path fill="#614235" d="M16 36v-8q3-4 6 0v8Z"/><path fill="#ca6045" d="M20 0l11 1-11 4z"/>',
 wall:'<path fill="#dfbe90" d="M3 11 32 7l6 4v18l-6 4V14L3 18Z"/><path fill="#ba916b" d="M3 15l29-5v22L3 36Z"/><path fill="none" stroke="#815d46" stroke-width="1.3" d="m3 22 28-5M3 29l29-5M15 13v7m7-1v6m-12-3v6m6-1v6"/><path fill="#b05132" d="m2 10 30-5 7 5v4l-7-3-30 5Z"/><path fill="#f18f58" d="m2 10 30-5 6 4-36 5Z"/>',
 path:'<path fill="#86a04b" d="m3 25 16-17 16 4 4 11-21 14L1 32Z"/><path fill="#eabb72" d="M6 34c0-13 23-10 20-17L16 8l5-4c3 7 18 9 13 17-3 6-18 5-15 16Z"/><path stroke="#b37745" stroke-width="2" d="m14 30 3-.8m4-5 3-1m5-6h2"/>',
 water:'<path fill="#65b3bd" d="M2 26q0-8 12-8t10-9c12-2 17 11 11 15Q19 38 7 32Z"/><path fill="none" stroke="#e2ffff" stroke-width="1.8" d="m6 24 8 .5m2 4 6-1m2-5 8-1"/><path fill="#638849" d="m12 18-7-8 7 3 2-11 3 11 5-5-5 11Z"/>',
 tree:'<path fill="#78513c" d="M17 17h6l1 19-6 2Z"/><circle cx="22" cy="15" r="12" fill="#629447"/><circle cx="14" cy="20" r="10" fill="#548140"/><circle cx="26" cy="21" r="10" fill="#387349"/><circle cx="17" cy="12" r="10" fill="#99b943"/><circle cx="12" cy="10" r="5" fill="#c5cf58"/>',
 flowers:'<path fill="#46834c" d="m20 37-15-10 11 1-7-15 11 13 9-16-4 16 12-6Z"/>'+[[11,14,'#fcad4b'],[27,13,'#ec7257'],[17,21,'#fff5d7']].map(([x,y,c])=>'<g transform="translate('+x+' '+y+')">'+Array.from({length:5},(_,i)=>'<circle cx="4" cy="0" r="3.8" fill="'+c+'" transform="rotate('+i*72+')"/>').join('')+'<circle r="3" fill="#e59036"/></g>').join(''),
 prop:'<path fill="#76513b" d="M4 9h32v13H4zm4 10h3v16H8zm22 0h3v16h-3Z"/><path fill="#d78e51" d="M3 8h34v5H3zm0 7h34v4H3zM1 25l4-4h30l4 4Z"/><path fill="#ad673e" d="M1 25h38v4H1Z"/>',
 erase:'<path fill="#ad5a47" d="M4 26 22 5q2-3 5 0l11 9-18 21H13Z"/><path fill="#f3b08e" d="M4 23 21 4l5-1 10 9-18 20h-5Z"/><path fill="#567488" d="M3 25 13 13l14 12-9 10h-6Z"/><path fill="#87a8b7" d="m4 23 9-10 11 10-8 10Z"/>'
};
export function illustration(kind){
 return '<svg viewBox="0 0 40 40" aria-hidden="true" class="ill">'+artwork[kind]+'</svg>';
}
