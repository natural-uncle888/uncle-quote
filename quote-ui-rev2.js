/* Quote Rev2 — 共用介面層；不更動原始資料欄位、計價及 API。 */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls = '', text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const button = (label, cls = 'qu-btn qu-btn-ghost', fn) => {
    const b = el('button', cls, label); b.type = 'button';
    if (fn) b.addEventListener('click', fn);
    return b;
  };
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const taipeiToday = () => new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const icon = (name) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24'); svg.setAttribute('width','20'); svg.setAttribute('height','20'); svg.setAttribute('fill','none'); svg.setAttribute('stroke','currentColor'); svg.setAttribute('stroke-width','1.8'); svg.setAttribute('stroke-linecap','round'); svg.setAttribute('stroke-linejoin','round'); svg.setAttribute('aria-hidden','true');
    const paths = {
      select:'M6 9l6 6 6-6', date:'M7 3v4m10-4v4M4 10h16M6 5h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z',
      time:'M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z', ok:'m5 12 4 4L19 6',
      danger:'M12 8v5m0 4h.01M10.3 4.6 2.7 18a1.6 1.6 0 0 0 1.4 2.4h15.8a1.6 1.6 0 0 0 1.4-2.4L13.7 4.6a2 2 0 0 0-3.4 0Z',
      info:'M12 11v5m0-8h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z', lock:'M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5z'
    };
    const p = document.createElementNS('http://www.w3.org/2000/svg','path'); p.setAttribute('d',paths[name]||paths.info); svg.append(p); return svg;
  };
  let active = null;
  const queue = [];
  let serial = 0;
  function show(options, builder) {
    return new Promise(resolve => {
      queue.push({options, builder, resolve});
      next();
    });
  }
  function next() {
    if (active || !queue.length || !document.body) return;
    const {options:o,builder,resolve} = queue.shift(), id = 'qu-dialog-' + (++serial);
    const before = document.activeElement;
    const dialog = el('dialog','qu-dialog qu-tone-' + (o.tone || 'info'));
    dialog.dataset.quDialog = '1';
    dialog.setAttribute('aria-labelledby',id+'-title');
    dialog.setAttribute('aria-modal','true');
    const card = el('section','qu-dialog-card');
    const header = el('header','qu-dialog-header');
    const stamp = el('span','qu-stamp'); stamp.append(icon(o.icon || (o.tone==='danger'?'danger':o.tone==='success'?'ok':'info')));
    const title = el('h2','qu-dialog-title',o.title || '提示'); title.id=id+'-title';
    header.append(stamp,title);
    const body = el('div','qu-dialog-body'), footer = el('footer','qu-dialog-footer');
    if (o.message) body.append(el('div','qu-message',o.message));
    card.append(header,body,footer); dialog.append(card);
    const previousOverflow = document.documentElement.style.overflow;
    let closed=false, fallback=false, backdrop;
    const close = (value) => {
      if (closed) return; closed=true;
      if (fallback) backdrop.remove(); else {try {dialog.close();} catch(_){} dialog.remove();}
      document.documentElement.style.overflow=previousOverflow;
      active=null;
      if (before?.isConnected && !before.disabled) {try{before.focus({preventScroll:true});}catch(_){}}
      resolve(value);
      queueMicrotask(next);
    };
    active={dialog,close};
    const api={body,footer,close,id,dialog,btn:button, error: (message) => {
      let err=$('.qu-error',body); if(!err){err=el('p','qu-error');err.setAttribute('role','alert');body.append(err);} err.textContent=message||'';
    }};
    try{ builder(api); }
    catch(err){ active=null;resolve(null);queueMicrotask(next);console.error(err);return; }
    dialog.addEventListener('cancel',e=>{e.preventDefault();close(null);});
    dialog.addEventListener('close',()=>{if(!closed) close(null);});
    // 選擇視窗可按 Esc 關閉；長篇注意事項不會自行關閉。
    dialog.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();close(null);}
      if(e.key==='Tab'){
        const focusable=[...dialog.querySelectorAll('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), [tabindex="0"]')].filter(n=>n.getClientRects().length);
        if(!focusable.length){e.preventDefault();return;}
        if(e.shiftKey && (document.activeElement===focusable[0]||!dialog.contains(document.activeElement))){e.preventDefault();focusable.at(-1).focus();}
        else if(!e.shiftKey && document.activeElement===focusable.at(-1)){e.preventDefault();focusable[0].focus();}
      }
    });
    // 不將視窗內部的暫存輸入傳到原本報價事件委派。
    dialog.addEventListener('input',e=>e.stopPropagation());
    dialog.addEventListener('change',e=>e.stopPropagation());
    const initial=$('[data-qu-initial]',dialog)||$('.qu-btn-primary',footer)||$('button',dialog);
    if(initial)initial.setAttribute('autofocus','');
    document.body.append(dialog);
    document.documentElement.style.overflow='hidden';
    try{dialog.showModal();}catch(_){
      fallback=true; backdrop=el('div','qu-dialog-fallback'); dialog.setAttribute('open',''); backdrop.append(dialog);document.body.append(backdrop);
    }
    requestAnimationFrame(()=>{if(!closed){initial?.focus({preventScroll:true});}});
  }
  const alert = (message, title, tone) => {
    const text=String(message ?? '');
    const severity=tone||(/失敗|錯誤|已逾期|無法|作廢/.test(text)?'danger':'info');
    return show({title:title|| (severity==='danger'?'請留意':'操作提示'),message:text,tone:severity},({footer,close})=>footer.append(button('知道了','qu-btn qu-btn-primary',()=>close(true))));
  };
  const notice = (title,message,tone='success',label='我已閱讀並關閉') =>
    show({title,message,tone},({footer,close})=>footer.append(button(label,'qu-btn qu-btn-primary',()=>close(true))));
  const confirm = (message,title='確認操作',label='確認',tone='danger') =>
    show({title,message,tone},({footer,close})=>footer.append(button('返回','qu-btn qu-btn-ghost',()=>close(false)),button(label,'qu-btn qu-btn-primary',()=>close(true)))).then(Boolean);
  const prompt = (title, label, placeholder, max=30) =>
    show({title,icon:'info'},({body,footer,close,error,id})=>{
      const input=el('input','qu-field');input.type='text';input.placeholder=placeholder;input.maxLength=max;input.id=id+'-input';input.autocomplete='off';input.dataset.quInitial='';
      const lab=el('label','qu-label',label);lab.htmlFor=input.id;body.append(lab,input);
      const submit=()=>{const v=input.value.trim();if(!v){error('請輸入'+label+'。');input.focus();return;}if(v.length>max){error('請勿超過 '+max+' 個字。');return;}close(v);};
      input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();submit();}});
      footer.append(button('取消','qu-btn qu-btn-ghost',()=>close(null)),button('確定','qu-btn qu-btn-primary',submit));
    });
  const cancelQuote = () =>
    show({title:'取消／作廢報價單',tone:'danger',message:'請選擇常見原因或自行填寫。作廢後，顧客將無法再確認此報價。'},({body,footer,close,id})=>{
      const textarea=el('textarea','qu-field');textarea.id=id+'-reason';textarea.rows=4;textarea.placeholder='輸入作廢原因（選填）';
      const chips=el('div','qu-chips');
      for(const [label,value] of [['客戶取消預約','客戶取消預約'],['資訊錯誤','資訊填寫錯誤，需重開報價'],['需調整內容','價格/內容需調整，將另行提供'],['重複建立','重複建立']]){
        chips.append(button(label,'qu-chip',e=>{textarea.value=value;[...chips.children].forEach(n=>n.classList.toggle('is-selected',n===e.currentTarget));}));
      }
      textarea.addEventListener('input',()=>{[...chips.children].forEach(n=>n.classList.remove('is-selected'));});
      const lab=el('label','qu-label','作廢原因');lab.htmlFor=textarea.id;
      const checkbox=el('input');checkbox.type='checkbox';checkbox.checked=true;checkbox.id=id+'-lock';
      const check=el('label','qu-check','');check.append(checkbox,el('span','','同時鎖定此報價（避免再次被變更）'));
      body.append(chips,lab,textarea,check);
      const submit=()=>close({reason:textarea.value.trim(),lock:checkbox.checked});
      textarea.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();submit();}});
      footer.append(button('返回','qu-btn qu-btn-ghost',()=>close(null)),button('確認作廢','qu-btn qu-btn-primary',submit));
    });
  const labels={quoteType:'報價單類型',quoteIssuedAt:'報價日期',estimateExpiry:'報價有效期限',cleanDate:'預設施工日期',cleanTime:'預約時間',promoPreset:'活動優惠',periodSel:'查詢期間',sortOrder:'排序方式',filterStatus:'狀態篩選',startDate:'開始日期',endDate:'結束日期',quietStart:'靜音開始時間',quietEnd:'靜音結束時間'};
  function fieldLabel(s) {
    return labels[s.id]||s.getAttribute('aria-label')||(s.classList.contains('service')?'服務項目':s.classList.contains('option')?'規格／補充說明':s.classList.contains('rule-type')?'優惠規則類型':'選擇'+(s.type==='date'?'日期':s.type==='time'?'時間':'項目'));
  }
  function pickSelect(s) {
    return show({title:fieldLabel(s),icon:'select'},({body,footer,close})=>{
      const options=[...s.options], list=el('div','qu-choice-list');
      // 較長的服務清單可直接搜尋。
      const search=options.length>=8?el('input','qu-field qu-search'):null;
      if(search){search.type='search';search.placeholder='搜尋選項';search.setAttribute('aria-label','搜尋選項');body.append(search);}
      function render(){
        list.replaceChildren();
        const q=search?.value.trim().toLowerCase()||'';
        let lastGroup=null, count=0;
        options.forEach((opt,index)=>{
          const group=opt.parentElement.tagName==='OPTGROUP'?opt.parentElement:null;
          if(opt.hidden||group?.hidden||(q&&!((opt.textContent+' '+(group?.label||'')).toLowerCase().includes(q))))return;
          if(group!==lastGroup && group){list.append(el('div','qu-choice-group',group.label));}
          lastGroup=group;
          const row=button('','qu-choice'+(index===s.selectedIndex?' is-selected':''));
          row.disabled=opt.disabled||!!group?.disabled;
          row.setAttribute('aria-pressed',String(index===s.selectedIndex));
          row.append(el('span','',opt.textContent.trim()||'未選擇'),icon('ok'));
          row.addEventListener('click',()=>close({index}));
          list.append(row);count++;
        });
        if(!count)list.append(el('p','qu-empty','沒有符合的選項'));
      }
      search?.addEventListener('input',render);render();body.append(list);
      footer.append(button('取消','qu-btn qu-btn-ghost',()=>close(null)));
    });
  }
  function pickDate(s) {
    const old=s.value||'', today=taipeiToday();
    let selected=old, view=(old||today).split('-').map(Number), year=view[0],month=view[1]-1;
    const validDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(new Date(v+'T12:00:00').getTime())&&iso(new Date(v+'T12:00:00'))===v&&(!s.min||v>=s.min)&&(!s.max||v<=s.max);
    return show({title:fieldLabel(s),icon:'date'},({body,footer,close,error,id})=>{
      const toolbar=el('div','qu-calendar-nav'), heading=el('div','qu-calendar-heading'), grid=el('div','qu-calendar-grid');
      const prevY=button('«','qu-icon-btn',()=>move(-12));prevY.setAttribute('aria-label','上一年');
      const prev=button('‹','qu-icon-btn',()=>move(-1));prev.setAttribute('aria-label','上個月');
      const nextM=button('›','qu-icon-btn',()=>move(1));nextM.setAttribute('aria-label','下個月');
      const nextY=button('»','qu-icon-btn',()=>move(12));nextY.setAttribute('aria-label','下一年');
      toolbar.append(prevY,prev,heading,nextM,nextY);body.append(toolbar,grid);
      const manual=el('input','qu-field qu-date-entry');manual.type='text';manual.inputMode='numeric';manual.placeholder='YYYY-MM-DD';manual.maxLength=10;manual.value=selected;manual.id=id+'-manual';
      const lab=el('label','qu-label qu-date-label','選定日期（可直接輸入）');lab.htmlFor=manual.id;
      const short=el('div','qu-date-actions');
      short.append(button('今天','qu-chip',()=>{if(validDate(today)){selected=today;manual.value=today;const [y,m]=today.split('-').map(Number);year=y;month=m-1;draw();error('');}}),button('清除日期','qu-chip',()=>{selected='';manual.value='';draw();error('');}));
      body.append(lab,manual,short);
      function draw(){
        heading.textContent=year+' 年 '+(month+1)+' 月';grid.replaceChildren();
        ['日','一','二','三','四','五','六'].forEach(d=>grid.append(el('span','qu-weekday',d)));
        const first=new Date(year,month,1).getDay(),days=new Date(year,month+1,0).getDate();
        for(let i=0;i<first;i++)grid.append(el('span','qu-day-space'));
        for(let d=1;d<=days;d++){
          const v=year+'-'+pad(month+1)+'-'+pad(d);
          const b=button(String(d),'qu-day'+(v===selected?' is-selected':'')+(v===today?' is-today':''),()=>{selected=v;manual.value=v;draw();error('');});
          b.disabled=!validDate(v);b.setAttribute('aria-label',v);b.setAttribute('aria-pressed',String(v===selected));grid.append(b);
        }
      }
      function move(n){const d=new Date(year,month+n,1);if(d.getFullYear()<1000||d.getFullYear()>9999)return;year=d.getFullYear();month=d.getMonth();draw();}
      manual.addEventListener('input',()=>{
        // 數字鍵盤輸入 20261226 也可自動格式化。
        if(/^\d{8}$/.test(manual.value))manual.value=manual.value.replace(/^(\d{4})(\d{2})(\d{2})$/,'$1-$2-$3');
        if(validDate(manual.value)){selected=manual.value;[year,month]=selected.split('-').map(Number);month--;draw();error('');}
        else if(!manual.value){selected='';draw();error('');}
      });
      const submit=()=>{const val=manual.value.trim();if(val&&!validDate(val)){error('請輸入有效日期，例如 2026-12-26。');manual.focus();return;}close({value:val});};
      manual.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();submit();}});
      draw();footer.append(button('取消','qu-btn qu-btn-ghost',()=>close(null)),button('套用日期','qu-btn qu-btn-primary',submit));
    });
  }
  function pickTime(s) {
    const original=s.value||'';
    return show({title:fieldLabel(s),icon:'time'},({body,footer,close,error,id})=>{
      const set=el('div','qu-time-fields');
      function field(label,value,max){
        const item=el('div','qu-time-unit');const input=el('input','qu-field qu-time-number');
        input.type='text';input.inputMode='numeric';input.maxLength=2;input.value=value;input.id=id+'-'+label;input.setAttribute('aria-label',label);
        const adjust=(diff)=>{const n=Number(input.value||0);input.value=pad((n+diff+max+1)%(max+1));updatePreview();};
        item.append(el('span','qu-label',label),button('＋','qu-time-step',()=>adjust(1)),input,button('−','qu-time-step',()=>adjust(-1)));
        input.addEventListener('input',()=>{input.value=input.value.replace(/\D/g,'').slice(0,2);updatePreview();});
        input.addEventListener('blur',()=>{if(input.value&&Number(input.value)<=max)input.value=pad(Number(input.value));});
        return {item,input};
      }
      const h=field('小時',original?original.slice(0,2):'09',23), m=field('分鐘',original?original.slice(3,5):'00',59);
      const preview=el('div','qu-time-preview');
      function value(){if(h.input.value===''||m.input.value==='')return null;const hh=Number(h.input.value),mm=Number(m.input.value);return Number.isInteger(hh)&&hh>=0&&hh<=23&&Number.isInteger(mm)&&mm>=0&&mm<=59?pad(hh)+':'+pad(mm):null;}
      function updatePreview(){const v=value();preview.textContent=v?((Number(v.slice(0,2))<12?'上午':Number(v.slice(0,2))<18?'下午':'晚上')+' '+v):'請輸入有效時間';}
      set.append(h.item,el('span','qu-time-colon',':'),m.item);body.append(preview,set);
      const quick=el('div','qu-chips qu-time-quick');
      for(const v of ['00','15','30','45'])quick.append(button(v+' 分','qu-chip',()=>{m.input.value=v;updatePreview();error('');}));
      body.append(quick,button('清除時間','qu-chip',()=>close({value:''})));
      const submit=()=>{const v=value();if(!v||(s.min&&v<s.min)||(s.max&&v>s.max)){error('請輸入 00:00 至 23:59 範圍的有效時間。');return;}close({value:v});};
      [h.input,m.input].forEach(n=>n.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();submit();}}));
      updatePreview();footer.append(button('取消','qu-btn qu-btn-ghost',()=>close(null)),button('套用時間','qu-btn qu-btn-primary',submit));
    });
  }
  const map=new WeakMap(), selector='select:not([multiple]), input[type="date"], input[type="time"]';
  function enhance(source){
    if(map.has(source)||source.closest('[data-qu-dialog]'))return;
    const kind=source.tagName==='SELECT'?'select':source.type;
    const wrap=el('span','qu-picker-wrap qu-picker-'+kind);
    if(source.classList.contains('rule-type'))wrap.classList.add('qu-promo-rule-picker');
    if(source.id==='promoPreset')wrap.classList.add('qu-promo-preset-picker');
    const proxy=button('','qu-picker-control');
    const valueLabel=el('span','qu-picker-value'), glyph=el('span','qu-picker-icon');
    glyph.append(icon(kind));proxy.append(valueLabel,glyph);proxy.setAttribute('aria-haspopup','dialog');
    source.before(wrap);wrap.append(source,proxy);source.classList.add('qu-picker-source');source.tabIndex=-1;source.setAttribute('aria-hidden','true');
    const state={wrap,proxy,valueLabel,glyph,kind};map.set(source,state);
    // 單一元件上的 setter 轉交給原生 DOM，讓 888 帶入、模式切換和舊資料回填能即時同步顯示。
    for(const prop of kind==='select'?['value','selectedIndex']:['value']){
      try{
        const desc=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(source),prop);
        if(desc?.get&&desc?.set)Object.defineProperty(source,prop,{configurable:true,get(){return desc.get.call(this);},set(v){desc.set.call(this,v);sync(source);}});
      }catch(_){}
    }
    const open=async()=>{
      if(source.disabled||source.readOnly||proxy.disabled||!source.isConnected||active)return;
      const result=await (kind==='select'?pickSelect(source):kind==='date'?pickDate(source):pickTime(source));
      if(!result||!source.isConnected||source.disabled||source.readOnly)return;
      if(kind==='select')source.selectedIndex=result.index;else source.value=result.value;
      sync(source);
      source.dispatchEvent(new Event('input',{bubbles:true}));
      source.dispatchEvent(new Event('change',{bubbles:true}));
      schedule();
    };
    proxy.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();open();});
    source.addEventListener('focus',()=>{if(!proxy.disabled&&proxy.getClientRects().length)proxy.focus({preventScroll:true});});
    source.addEventListener('click',e=>{e.preventDefault();open();});
    source.addEventListener('change',()=>sync(source));
    sync(source);
  }
  function sync(source){
    const s=map.get(source);if(!s)return;
    const {wrap,proxy,valueLabel,glyph,kind}=s;
    // 類別標籤仍在欄位下方，不塞進選擇器容器。
    const category=wrap.querySelector('.service-cat-tag');if(category)wrap.after(category);
    const hidden=source.hidden||source.classList.contains('d-none')||getComputedStyle(source).display==='none';
    if(wrap.hidden!==hidden)wrap.hidden=hidden;
    const disabled=source.disabled||source.readOnly||source.matches(':disabled');
    if(proxy.disabled!==disabled)proxy.disabled=disabled;
    let text=kind==='select'?(source.selectedOptions[0]?.textContent.trim()||'請選擇'):source.value;
    if(!text)text=kind==='date'?'選擇日期':kind==='time'?'選擇時間':'請選擇';
    if(valueLabel.textContent!==text)valueLabel.textContent=text;
    const title=fieldLabel(source)+ '：'+text;
    if(proxy.getAttribute('aria-label')!==title)proxy.setAttribute('aria-label',title);
    proxy.classList.toggle('is-placeholder',!source.value);proxy.classList.toggle('is-readonly',disabled);
    if(glyph.dataset.kind!==(disabled?'lock':kind)){glyph.dataset.kind=disabled?'lock':kind;glyph.replaceChildren(icon(glyph.dataset.kind));}
  }
  let pending=false;
  function refresh(){
    pending=false;
    document.querySelectorAll(selector).forEach(source=>{if(!source.closest('[data-qu-dialog]')){enhance(source);sync(source);}});
  }
  function schedule(){if(pending)return;pending=true;requestAnimationFrame(refresh);}
  function init(){
    document.documentElement.classList.add('quote-rev2');
    document.querySelectorAll('input[id="customerPhone"],input[id="technicianPhone"]').forEach(e=>{e.inputMode='tel';e.autocomplete='tel';});
    refresh();next();
    const observer=new MutationObserver(records=>{
      if(records.some(r=>!r.target.closest?.('[data-qu-dialog]')))schedule();
    });
    observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','style','disabled','readonly','selected','hidden','value']});
    document.addEventListener('input',schedule,true);document.addEventListener('change',schedule,true);
    window.addEventListener('pageshow',schedule);window.addEventListener('resize',schedule);
  }
  window.QuoteUI={alert,notice,confirm,prompt,cancelQuote,refresh:schedule,version:'Quote Rev2'};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
