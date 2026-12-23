import {getMovie,getHall,getSession,hallSeats} from './data.js';
import {occupiedSeats,calculateTotal,MAX_BOOKING_SEATS} from './model.js';
export const $=id=>document.getElementById(id);
export const money=n=>new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:0}).format(n);
export function formatDate(key,options={day:'numeric',month:'long'}){
  return new Intl.DateTimeFormat('ru-RU',options).format(new Date(key+'T12:00:00'));
}
export function el(tag,cls='',text=''){
  const node=document.createElement(tag);if(cls)node.className=cls;if(text)node.textContent=text;return node;
}
function button(text,cls,action){
  const node=el('button',cls,text);node.type='button';node.addEventListener('click',action);return node;
}
export function renderDates(dates,current,onSelect){
  $('dates').replaceChildren(...dates.map(date=>{
    const b=button('', 'date'+(date===current?' active':''),()=>onSelect(date));
    b.setAttribute('aria-pressed',String(date===current));
    b.append(el('span','',formatDate(date,{weekday:'short'})),el('strong','',formatDate(date,{day:'numeric'})),el('span','',formatDate(date,{month:'short'})));return b;
  }));
}
export function renderFilms(sessions,onSelect){
  const container=$('films');container.replaceChildren();
  if(!sessions.length){container.append(el('div','empty','Фильмы не найдены. Попробуйте изменить запрос.'));return;}
  const groups=new Map();
  for(const session of sessions){if(!groups.has(session.movieId))groups.set(session.movieId,[]);groups.get(session.movieId).push(session);}
  for(const [movieId,items] of groups){
    const movie=getMovie(movieId);const film=el('article','film');
    const poster=el('div','movie-poster');
    const image=el('img','poster-image');image.src=movie.poster;image.alt='Постер фильма «'+movie.title+'»';image.width=100;image.height=148;
    image.addEventListener('error',()=>{image.remove();poster.append(el('span','poster-fallback',movie.title));},{once:true});
    poster.append(image);
    const content=el('div','film-content');
    content.append(el('h3','film-title',movie.title),el('div','metadata',movie.genre+' · '+movie.year+' · '+movie.duration+' мин · '+movie.age),el('p','description',movie.description));
    const list=el('div','sessions');
    for(const s of items){
      const b=button('','session',()=>onSelect(s.id));
      b.setAttribute('aria-label',movie.title+', '+s.time+', '+money(s.price));
      b.append(el('strong','',s.time),el('small','',getHall(s.hallId).title+' · 2D'),el('span','',money(s.price)));list.append(b);
    }
    content.append(list);film.append(poster,content);container.append(film);
  }
}
export function renderBooking(session,bookings,selected,editingId,blocked,onToggle){
  const movie=getMovie(session.movieId),hall=getHall(session.hallId);
  $('booking-title').textContent=movie.title;
  $('booking-info').textContent=formatDate(session.date)+' · '+session.time+' · '+hall.title+' · '+movie.age;
  $('summary-title').textContent=editingId?'Изменение брони':'Ваш заказ';
  const occupied=occupiedSeats(bookings,session.id,editingId);
  $('seat-map').replaceChildren();
  const seats=hallSeats(hall);
  for(let row=1;row<=hall.rows;row++){
    const line=el('div','seat-row');line.append(el('span','row-number',String(row)));
    for(const seat of seats.filter(s=>s.row===row)){
      const state=occupied.has(seat.id)?'taken':selected.has(seat.id)?'selected':'free';
      const b=button(String(seat.col),'seat '+state,()=>onToggle(seat.id));
      b.disabled=state==='taken';b.dataset.seat=seat.id;
      b.setAttribute('aria-label',`Ряд ${seat.row}, место ${seat.col}, ${state==='taken'?'занято':state==='selected'?'выбрано':'свободно'}`);
      b.setAttribute('aria-pressed',String(state==='selected'));line.append(b);
    }
    $('seat-map').append(line);
  }
  const counter=$('seat-limit');
  counter.textContent=`Выбрано: ${selected.size} из ${MAX_BOOKING_SEATS} мест`+(selected.size>=MAX_BOOKING_SEATS?' · Лимит достигнут':'');
  counter.classList.toggle('limit-reached',selected.size>=MAX_BOOKING_SEATS);
  $('selected-list').replaceChildren();
  if(!selected.size)$('selected-list').textContent='Выберите свободные места на схеме.';
  else for(const id of [...selected].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}))){
    const [row,col]=id.split('-');$('selected-list').append(el('span','chip',`Ряд ${row}, место ${col}`));
  }
  $('unit-price').textContent=money(session.price);$('total-price').textContent=money(calculateTotal(session,[...selected]));
  $('confirm-booking').textContent=editingId?'Сохранить изменения':'Забронировать';
  $('confirm-booking').disabled=blocked||!selected.size||selected.size>MAX_BOOKING_SEATS;
  $('clear-seats').disabled=!selected.size;
}
export function renderOrders(bookings,onEdit,onCancel,blocked){
  const list=$('bookings-list');list.replaceChildren();
  if(!bookings.length){const empty=el('div','empty');empty.append(el('h2','','Пока нет бронирований'),el('p','','Выберите фильм и удобные места.'));const a=el('a','button primary','К афише');a.href='#schedule';empty.append(a);list.append(empty);return;}
  for(const b of [...bookings].sort((a,b)=>b.createdAt.localeCompare(a.createdAt))){
    const s=getSession(b.sessionId),movie=getMovie(s.movieId),order=el('article','order panel');
    const info=el('div');info.append(el('div','eyebrow','БРОНЬ '+b.id.slice(-8).toUpperCase()),el('h2','',movie.title),el('p','',formatDate(s.date)+' · '+s.time+' · '+getHall(s.hallId).title),el('p','',b.seats.map(id=>{const [r,c]=id.split('-');return 'ряд '+r+', место '+c;}).join(' · ')),el('strong','',money(b.total)));
    const actions=el('div','order-actions');const edit=button('Изменить','button secondary',()=>onEdit(b.id));const cancel=button('Отменить','button danger',()=>onCancel(b.id));edit.disabled=cancel.disabled=blocked;actions.append(edit,cancel);order.append(info,actions);list.append(order);
  }
}
