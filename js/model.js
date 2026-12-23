import {getSession,getHall,hallSeats,initialOccupied,getMovie} from './data.js';
export const MAX_BOOKING_SEATS=4;
export const SEAT_LIMIT_MESSAGE=`На одну бронь можно выбрать не более ${MAX_BOOKING_SEATS} мест.`;

export function toggleSeatSelection(selected,id){
  const next=new Set(selected);
  if(next.has(id))next.delete(id);
  else{
    if(next.size>=MAX_BOOKING_SEATS)throw new Error(SEAT_LIMIT_MESSAGE);
    next.add(id);
  }
  return next;
}
export function occupiedSeats(bookings,sessionId,excludeId=null){
  return new Set([...initialOccupied(sessionId),...bookings.filter(b=>b.sessionId===sessionId && b.id!==excludeId).flatMap(b=>b.seats)]);
}
function checkSelection(bookings,sessionId,seats,excludeId=null,enforceLimit=true){
  const session=getSession(sessionId);
  if(!session)throw new Error('Сеанс не найден.');
  if(!Array.isArray(seats)||!seats.length)throw new Error('Выберите хотя бы одно место.');
  if(enforceLimit&&seats.length>MAX_BOOKING_SEATS)throw new Error(SEAT_LIMIT_MESSAGE);
  const valid=new Set(hallSeats(getHall(session.hallId)).map(s=>s.id));
  if(new Set(seats).size!==seats.length||seats.some(s=>!valid.has(s)))throw new Error('Некорректный набор мест.');
  const occupied=occupiedSeats(bookings,sessionId,excludeId);
  if(seats.some(s=>occupied.has(s)))throw new Error('Одно из выбранных мест уже занято.');
  return session;
}
export function validateSelection(bookings,sessionId,seats,excludeId=null){
  return checkSelection(bookings,sessionId,seats,excludeId,true);
}
export function calculateTotal(session,seats){return session.price*seats.length;}
export function createBooking(bookings,sessionId,seats,id,createdAt=new Date().toISOString()){
  const session=validateSelection(bookings,sessionId,seats);
  if(typeof id!=='string'||!id||bookings.some(b=>b.id===id))throw new Error('Некорректный номер брони.');
  const booking={id,sessionId,seats:[...seats],total:calculateTotal(session,seats),createdAt};
  return [...bookings,booking];
}
export function updateBooking(bookings,id,seats){
  const booking=bookings.find(b=>b.id===id);
  if(!booking)throw new Error('Бронирование не найдено.');
  const session=validateSelection(bookings,booking.sessionId,seats,id);
  return bookings.map(b=>b.id===id?{...b,seats:[...seats],total:calculateTotal(session,seats)}:b);
}
export function cancelBooking(bookings,id){
  if(!bookings.some(b=>b.id===id))throw new Error('Бронирование не найдено.');
  return bookings.filter(b=>b.id!==id);
}
export function filterSessions(sessions,query='',sort='time'){
  const q=query.trim().toLocaleLowerCase('ru');
  const list=sessions.filter(s=>getMovie(s.movieId).title.toLocaleLowerCase('ru').includes(q));
  return list.sort((a,b)=>sort==='price'?a.price-b.price||a.time.localeCompare(b.time):a.time.localeCompare(b.time));
}
export function validateState(value){
  if(!value||value.version!==1||!Array.isArray(value.bookings))throw new Error('Неверный формат хранилища.');
  let checked=[];
  for(const b of value.bookings){
    if(!b||typeof b.createdAt!=='string'||!Number.isFinite(Date.parse(b.createdAt)))throw new Error('Неверная дата создания.');
    const session=checkSelection(checked,b.sessionId,b.seats,null,false);
    if(typeof b.id!=='string'||!b.id||checked.some(item=>item.id===b.id))throw new Error('Некорректный номер брони.');
    if(calculateTotal(session,b.seats)!==b.total)throw new Error('Неверная стоимость.');
    checked.push({id:b.id,sessionId:b.sessionId,seats:[...b.seats],total:b.total,createdAt:b.createdAt});
  }
  return checked;
}
