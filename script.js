const LEAD_ENDPOINT='https://lead-relay.leestygpt.workers.dev/lead/5DYGLT6NU6';
const toggle=document.getElementById('menuToggle'), nav=document.getElementById('nav');
function closeMenu(){nav.classList.remove('open');toggle.setAttribute('aria-expanded','false');}
toggle.addEventListener('click',()=>toggle.setAttribute('aria-expanded',String(nav.classList.toggle('open'))));
nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});

const rates={express:1300,technical:1800,visual:1900,standard:3000};
const names={express:'Экспресс',technical:'Технический',visual:'Визуальный',standard:'Стандарт'};
const area=document.getElementById('calcArea'), range=document.getElementById('areaRange'), packageSelect=document.getElementById('calcPackage');
const numberFormat=new Intl.NumberFormat('ru-RU');
function updateCalculation(){
  const size=Number(area.value), price=rates[packageSelect.value];
  const valid=Number.isFinite(size)&&size>=1&&size<=100000;
  document.getElementById('calcResult').textContent=valid?'от '+numberFormat.format(Math.round(size*price))+' ₽':'Укажите площадь';
  document.getElementById('calcBreakdown').textContent=valid?numberFormat.format(size)+' м² × '+numberFormat.format(price)+' ₽/м²':'Введите площадь от 1 до 100 000 м².';
  range.value=Math.max(Number(range.min),Math.min(Number(range.max),size||100));
}
area.addEventListener('input',updateCalculation);
range.addEventListener('input',()=>{area.value=range.value;updateCalculation();});
packageSelect.addEventListener('change',updateCalculation);
document.querySelectorAll('[data-package]').forEach(a=>a.addEventListener('click',()=>{packageSelect.value=a.dataset.package;updateCalculation();}));
const form=document.getElementById('leadForm'), status=document.getElementById('formStatus');
document.getElementById('calcContact').addEventListener('click',()=>{if(area.valueAsNumber>=1&&area.valueAsNumber<=100000)form.elements.area.value=area.value;form.elements.package.value=names[packageSelect.value];});
function requestDetails(fields, search) {
  const extra = {};
  const params = new URLSearchParams(search);
  const isMatch = (key, value) => params.getAll(key).length === 1 && params.get(key) === value;
  if (isMatch('utm_source','cpa') && isMatch('utm_campaign','commercial_msk')) {
    extra['Метка ссылки'] = 'CPA · коммерческие помещения · Москва и область';
  }
  const format = Object.keys(names).find(key => names[key] === fields.package.value);
  const size = fields.area.valueAsNumber;
  if (format && Number.isFinite(size) && size >= 1 && size <= 100000) {
    extra['Ориентир по выбранному формату'] = 'от ' + numberFormat.format(Math.round(size * rates[format])) + ' ₽';
  }
  return extra;
}
function say(text,error=false){status.textContent=text;status.classList.toggle('error',error);}
form.addEventListener('submit',async e=>{
  e.preventDefault();const f=form.elements;
  const invalid=[f.name,f.phone,f.consent].filter(el=>{const bad=el.type==='checkbox'?!el.checked:el.value.trim().length<2;el.setAttribute('aria-invalid',String(bad));return bad;});
  if(invalid.length){say('Укажите имя, контакт и подтвердите согласие на обработку данных.',true);invalid[0].focus();return;}
  if(f.area.value&&(!Number.isFinite(f.area.valueAsNumber)||f.area.valueAsNumber<1||f.area.valueAsNumber>100000)){f.area.setAttribute('aria-invalid','true');say('Укажите площадь от 1 до 100 000 м² или оставьте поле пустым.',true);f.area.focus();return;}
  f.area.setAttribute('aria-invalid','false');
  const b=form.querySelector('button[type=submit]');b.disabled=true;say('Отправляем заявку…');
  try{
    const r=await fetch(LEAD_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:f.name.value.trim(),phone:f.phone.value.trim(),'Тип помещения':f.object.value,'Площадь, м²':f.area.value,'Формат':f.package.value,...requestDetails(f,window.location.search),'Комментарий':f.message.value.trim(),'Согласие на обработку ПД':'да',_gotcha:f._gotcha.value})});
    if(!r.ok||!(await r.json()).ok)throw new Error('delivery');
    form.reset();say('Заявка отправлена. Свяжемся с вами по указанному контакту.');
  }catch{say('Не удалось отправить заявку. Свяжитесь с нами по указанным контактам или в Telegram.',true);}finally{b.disabled=false;}
});
updateCalculation();
