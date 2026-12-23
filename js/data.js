// Реальные фильмы; расписание и цены демонстрационные.
export const movies = [
  {id:'interstellar', title:'Интерстеллар', genre:'Фантастика', duration:169, year:2014, age:'12+', poster:'assets/interstellar.jpg', description:'Команда исследователей отправляется в космос в поисках нового дома для человечества.'},
  {id:'batman', title:'Бэтмен', genre:'Детектив', duration:176, year:2022, age:'16+', poster:'assets/batman.jpg', description:'Бэтмен расследует серию преступлений в Готэме и раскрывает коррупцию.'},
  {id:'dune', title:'Дюна: Часть вторая', genre:'Фантастика', duration:166, year:2024, age:'16+', poster:'assets/dune.jpg', description:'Пол Атрейдес присоединяется к фременам на планете Арракис.'},
  {id:'oppenheimer', title:'Оппенгеймер', genre:'Драма', duration:180, year:2023, age:'16+', poster:'assets/oppenheimer.jpg', description:'История физика Роберта Оппенгеймера и его роли в Манхэттенском проекте.'},
  {id:'spiderverse', title:'Человек-паук: Через вселенные', genre:'Анимация', duration:117, year:2018, age:'6+', poster:'assets/spiderverse.jpg', description:'Майлз Моралес знакомится с героями из параллельных вселенных.'},
  {id:'budapest', title:'Отель «Гранд Будапешт»', genre:'Комедия', duration:100, year:2014, age:'16+', poster:'assets/budapest.jpg', description:'Консьерж престижного отеля и его помощник оказываются в центре приключений.'},
];
export const halls = [
  {id:'h1', title:'Зал 1', rows:6, cols:8},
  {id:'h2', title:'Зал 2', rows:5, cols:8}
];
const slots = [
  {movieId:'interstellar', hallId:'h1', time:'11:00', price:350},
  {movieId:'spiderverse', hallId:'h2', time:'11:20', price:320},
  {movieId:'batman', hallId:'h2', time:'13:40', price:360},
  {movieId:'dune', hallId:'h1', time:'14:15', price:400},
  {movieId:'spiderverse', hallId:'h2', time:'17:00', price:380},
  {movieId:'oppenheimer', hallId:'h1', time:'17:20', price:450},
  {movieId:'batman', hallId:'h2', time:'19:20', price:500},
  {movieId:'budapest', hallId:'h1', time:'20:40', price:420},
];
export const dateKey = (date = new Date()) => [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
export function weekDates(now = new Date()) {
  return Array.from({length:7}, (_,i)=>{const d=new Date(now);d.setDate(d.getDate()+i);return dateKey(d)});
}
export function sessionsFor(date) {
  return slots.map((slot,i)=>({...slot,date,id:date+'-'+(i+1)})).sort((a,b)=>a.time.localeCompare(b.time));
}
export function getSession(id) {
  if(typeof id!=='string'||!/^\d{4}-\d{2}-\d{2}-[1-8]$/.test(id))return undefined;
  const key=id.slice(0,10), date=new Date(key+'T12:00:00');
  if(!Number.isFinite(date.getTime())||dateKey(date)!==key)return undefined;
  return sessionsFor(key).find(s=>s.id===id);
}
export const getMovie = id=>movies.find(m=>m.id===id);
export const getHall = id=>halls.find(h=>h.id===id);
export function hallSeats(hall) {
  return Array.from({length:hall.rows*hall.cols},(_,i)=>({id:`${Math.floor(i/hall.cols)+1}-${i%hall.cols+1}`,row:Math.floor(i/hall.cols)+1,col:i%hall.cols+1}));
}
// Предустановленные брони имитируют уже проданные места, отдельно для каждого сеанса.
export function initialOccupied(sessionId) {
  const offset=Number(sessionId.at(-1))%3;
  return ['1-4','2-5','3-3',`4-${2+offset}`,'5-6'];
}
