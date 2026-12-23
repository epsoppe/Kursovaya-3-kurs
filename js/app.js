import {weekDates,sessionsFor,getSession} from './data.js';
import {createBooking,updateBooking,cancelBooking,filterSessions,occupiedSeats,toggleSeatSelection,MAX_BOOKING_SEATS,SEAT_LIMIT_MESSAGE} from './model.js';
import {loadBookings,saveBookings,resetBookings,STORAGE_KEY} from './storage.js';
import {$,renderDates,renderFilms,renderBooking,renderOrders} from './view.js';

let storage;
try{storage=window.localStorage;}catch(e){storage={getItem(){throw e},setItem(){throw e}}}
const dates=weekDates();
let date=dates[0],sessionId=null,editingId=null,selected=new Set(),pendingCancel=null;
let {bookings,error:storageError}=loadBookings(storage);
function showNotice(message){$('notice').textContent=message;$('notice').hidden=!message;}
function showError(message){$('booking-error').textContent=message;$('booking-error').hidden=!message;}
function renderStatus(){
  $('booking-count').textContent=bookings.length;
  $('storage-message').textContent=storageError||'';$('storage-error').hidden=!storageError;
}
function renderSchedule(){
  renderDates(dates,date,d=>{date=d;renderSchedule();});
  renderFilms(filterSessions(sessionsFor(date),$('search').value,$('sort').value),id=>openSession(id));
}
function syncBooking(){
  if(!sessionId)return;
  renderBooking(getSession(sessionId),bookings,selected,editingId,!!storageError,id=>{
    try{
      selected=toggleSeatSelection(selected,id);
      showError(selected.size>MAX_BOOKING_SEATS?'Сократите выбор до четырёх мест.':'');
    }catch(error){showError(error.message);return;}
    syncBooking();
    // Восстанавливаем фокус после перерисовки схемы.
    $('seat-map').querySelector('[data-seat="'+id+'"]')?.focus();
  });
}
function openSession(id,bookingId=null){
  const current=bookingId?bookings.find(b=>b.id===bookingId):null;
  if(!getSession(id)|| (bookingId&&!current))return;
  sessionId=id;editingId=bookingId;selected=new Set(current?.seats||[]);showError(selected.size>MAX_BOOKING_SEATS?SEAT_LIMIT_MESSAGE+' Сократите существующую бронь.':'');
  if(location.hash==='#choose')route();else location.hash='choose';
}
function route(){
  let page=location.hash.slice(1);
  if(page==='choose'&&!sessionId){location.hash='schedule';return;}
  if(!['choose','bookings','schedule'].includes(page))page='schedule';
  $('schedule-view').hidden=page!=='schedule';
  $('booking-view').hidden=page!=='choose';
  $('bookings-view').hidden=page!=='bookings';
  $('nav-schedule').toggleAttribute('aria-current',page!=='bookings');
  if(page!=='bookings')$('nav-schedule').setAttribute('aria-current','page');
  $('nav-bookings').toggleAttribute('aria-current',page==='bookings');
  if(page==='bookings')$('nav-bookings').setAttribute('aria-current','page');
  if(page==='schedule')renderSchedule();
  if(page==='choose'){
    $('back').textContent=editingId?'← Назад к бронированиям':'← Назад к расписанию';syncBooking();
  }
  if(page==='bookings')renderOrders(bookings,id=>{const b=bookings.find(b=>b.id===id);if(b)openSession(b.sessionId,id);},id=>{pendingCancel=id;$('cancel-dialog').returnValue='';$('cancel-dialog').showModal();},!!storageError);
  renderStatus();
}
function refresh(){
  const result=loadBookings(storage);bookings=result.bookings;storageError=result.error;renderStatus();
  if(storageError)throw new Error(storageError);
}
function commit(next){saveBookings(storage,next);bookings=next;renderStatus();}
$('search').addEventListener('input',renderSchedule);
$('sort').addEventListener('change',renderSchedule);
$('clear-seats').addEventListener('click',()=>{selected.clear();showError('');syncBooking();});
$('back').addEventListener('click',()=>{location.hash=editingId?'bookings':'schedule';});
$('confirm-booking').addEventListener('click',()=>{
  try{
    refresh();const seats=[...selected];const next=editingId?updateBooking(bookings,editingId,seats):createBooking(bookings,sessionId,seats,(globalThis.crypto?.randomUUID?.()||('b-'+Date.now()+'-'+Math.random().toString(36).slice(2))));
    commit(next);showNotice(editingId?'Изменения бронирования сохранены.':'Бронирование успешно оформлено.');selected.clear();sessionId=null;editingId=null;location.hash='bookings';
  }catch(e){
    if(sessionId&&!storageError){const occupied=occupiedSeats(bookings,sessionId,editingId);selected=new Set([...selected].filter(s=>!occupied.has(s)));}
    showError(e.message);syncBooking();
  }
});
$('cancel-dialog').addEventListener('close',()=>{
  if($('cancel-dialog').returnValue==='cancel'&&pendingCancel){
    try{refresh();commit(cancelBooking(bookings,pendingCancel));showNotice('Бронирование отменено. Места освобождены.');}
    catch(e){showNotice(e.message);}
    route();
  }
  pendingCancel=null;
});
$('reset-storage').addEventListener('click',()=>{$('reset-dialog').returnValue='';$('reset-dialog').showModal();});
$('reset-dialog').addEventListener('close',()=>{
  if($('reset-dialog').returnValue!=='reset')return;
  try{resetBookings(storage);bookings=[];storageError=null;sessionId=null;editingId=null;selected.clear();showNotice('Начальное состояние восстановлено.');location.hash='schedule';route();}
  catch(e){showNotice(e.message);}
});
window.addEventListener('hashchange',()=>{route();window.scrollTo(0,0);});
window.addEventListener('storage',e=>{
  if(e.key!==STORAGE_KEY&&e.key!==null)return;
  ({bookings,error:storageError}=loadBookings(storage));
  if(editingId&&!bookings.some(b=>b.id===editingId)){editingId=null;sessionId=null;selected.clear();location.hash='bookings';}
  if(sessionId){const occupied=occupiedSeats(bookings,sessionId,editingId);selected=new Set([...selected].filter(s=>!occupied.has(s)));}
  showNotice('Локальные данные обновлены в другой вкладке.');route();
});
route();
