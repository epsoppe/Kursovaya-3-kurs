import {validateState} from './model.js';
export const STORAGE_KEY='kinoplan.bookings.v2';
export function loadBookings(storage){
  try{
    const raw=storage.getItem(STORAGE_KEY);
    return {bookings:raw===null?[]:validateState(JSON.parse(raw)),error:null};
  }catch(e){return {bookings:[],error:'Не удалось загрузить сохранённые данные. Восстановите начальное состояние перед бронированием.'};}
}
export function saveBookings(storage,bookings){
  validateState({version:1,bookings});
  try{storage.setItem(STORAGE_KEY,JSON.stringify({version:1,bookings}));}
  catch(e){throw new Error('Не удалось сохранить данные. Проверьте настройки браузера и свободное место.');}
}
export function resetBookings(storage){saveBookings(storage,[]);}
