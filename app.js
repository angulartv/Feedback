// Simple Feedback Hub frontend (no server) - stores in localStorage
const qs = s=>document.querySelector(s);
const qsa = s=>document.querySelectorAll(s);

// Elements
const projectsListEl = qs('#projects-list');
const projectTitleEl = qs('#project-title');
const uploadInput = qs('#upload-image');
const screenWrap = qs('#screen-wrap');
const commentsList = qs('#comments-list');
const nameInput = qs('#name-input');
const textInput = qs('#text-input');
const tagSelect = qs('#tag-select');
const sendBtn = qs('#send-btn');
const addProjectBtn = qs('#add-project');
const adminBtn = qs('#admin-btn');
const exportBtn = qs('#export-json');

const pinModal = qs('#pin-modal');
const pinCoords = qs('#pin-coords');
const pinName = qs('#pin-name');
const pinText = qs('#pin-text');
const pinTag = qs('#pin-tag');
const pinSave = qs('#pin-save');
const pinCancel = qs('#pin-cancel');

let state = { projects: [], active: null };
let currentPin = null; // {x,y}

function saveState(){ localStorage.setItem('feedback_hub', JSON.stringify(state)); }
function loadState(){ const s = localStorage.getItem('feedback_hub'); if(s) state = JSON.parse(s); else {
  // seed one project from mockup
  state.projects = [{id: 'scene', title:'Scene · Web App', image:null, comments:[]}]; state.active='scene'; saveState(); }
}

function renderProjects(){ projectsListEl.innerHTML=''; state.projects.forEach(p=>{
  const li=document.createElement('li'); li.textContent=p.title; li.className='project-item'; if(p.id===state.active) li.classList.add('active');
  li.onclick=()=>{ state.active=p.id; render(); saveState(); }
  projectsListEl.appendChild(li);
}); }

function render(){ const project = state.projects.find(x=>x.id===state.active);
  if(!project){ projectTitleEl.textContent='Proyecto · Selecciona un proyecto'; screenWrap.innerHTML='Sube o arrastra una captura aquí'; commentsList.innerHTML=''; return; }
  projectTitleEl.textContent = project.title + ' · Feedback público';
  // image
  screenWrap.innerHTML='';
  if(project.image){ const img = new Image(); img.src = project.image; img.onload = ()=>{ screenWrap.appendChild(img); renderPins(); }
    img.className='screen-image';
  } else { screenWrap.textContent='Sube o arrastra una captura aquí'; }
  renderComments(); }

function renderPins(){ const project = state.projects.find(x=>x.id===state.active); if(!project || !project.image) return;
  // remove existing pins
  qsa('.pin').forEach(n=>n.remove());
  project.comments.forEach((c,i)=>{ if(c.x==null) return; const pin = document.createElement('div'); pin.className='pin'; pin.style.left=(c.x*100)+'%'; pin.style.top=(c.y*100)+'%'; pin.title=c.text; pin.onclick=(e)=>{ e.stopPropagation(); highlightComment(i); }
    screenWrap.appendChild(pin);
  }); }

function renderComments(){ commentsList.innerHTML=''; const project = state.projects.find(x=>x.id===state.active); if(!project) return;
  project.comments.forEach((c,i)=>{
    const div=document.createElement('div'); div.className='comment';
    const who = c.name ? c.name : 'Anónimo';
    div.innerHTML = `<strong>${escapeHtml(who)}</strong> <span class="tag">${escapeHtml(c.tag||'General')}</span>
      <p>${escapeHtml(c.text)}</p>`;
    div.onclick=()=>{ if(c.x!=null){ // scroll to pin (visual)
        // temporarily pulse pin
        const pins = qsa('.pin'); if(pins[i]){ pins[i].style.transform='translate(-50%,-50%) scale(1.25)'; setTimeout(()=>pins[i].style.transform='translate(-50%,-50%) scale(1)',500); }
      }
    }
    commentsList.appendChild(div);
  }); }

function highlightComment(i){ const child = commentsList.children[i]; if(child){ child.style.background='#f8fafc'; setTimeout(()=>child.style.background='',400); } }

function escapeHtml(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

// upload handling
uploadInput.addEventListener('change', e=>{
  const f = e.target.files[0]; if(!f) return; const reader = new FileReader(); reader.onload = ()=>{
    const project = state.projects.find(x=>x.id===state.active); if(!project) return alert('Selecciona proyecto'); project.image = reader.result; saveState(); render(); }
  reader.readAsDataURL(f);
});

// drag and drop
screenWrap.addEventListener('dragover', e=>{ e.preventDefault(); screenWrap.classList.add('drag'); });
screenWrap.addEventListener('dragleave', e=>{ screenWrap.classList.remove('drag'); });
screenWrap.addEventListener('drop', e=>{
  e.preventDefault(); screenWrap.classList.remove('drag'); const f = e.dataTransfer.files[0]; if(f && f.type.startsWith('image/')){ const reader=new FileReader(); reader.onload=()=>{ const project = state.projects.find(x=>x.id===state.active); project.image = reader.result; saveState(); render(); }; reader.readAsDataURL(f); }
});

// clicking on image to add pin
screenWrap.addEventListener('click', e=>{
  const project = state.projects.find(x=>x.id===state.active); if(!project || !project.image) return; const rect = screenWrap.getBoundingClientRect(); const x = (e.clientX - rect.left) / rect.width; const y = (e.clientY - rect.top) / rect.height; currentPin = {x: clamp01(x), y: clamp01(y)}; pinCoords.textContent = `Coordenadas: ${Math.round(currentPin.x*100)}%, ${Math.round(currentPin.y*100)}%`;
  pinName.value = nameInput.value || '';
  pinText.value = '';
  pinTag.value = tagSelect.value;
  pinModal.classList.remove('hidden');
});

pinCancel.onclick = ()=>{ pinModal.classList.add('hidden'); currentPin=null; }
pinSave.onclick = ()=>{
  const project = state.projects.find(x=>x.id===state.active); if(!project) return;
  const comment = { name: pinName.value||null, text: pinText.value||'', tag: pinTag.value, x: currentPin.x, y: currentPin.y, created: Date.now() };
  project.comments.push(comment); saveState(); render(); pinModal.classList.add('hidden'); currentPin=null;
}

// send comment without pin (list only)
sendBtn.onclick = ()=>{
  const project = state.projects.find(x=>x.id===state.active); if(!project) return alert('Selecciona proyecto');
  if(!textInput.value.trim()) return alert('Escribe tu feedback');
  project.comments.push({ name: nameInput.value||null, text: textInput.value, tag: tagSelect.value, x:null, y:null, created: Date.now() });
  textInput.value=''; nameInput.value=''; saveState(); render(); }

function clamp01(v){ return Math.max(0, Math.min(1, v)); }

// add project (very simple admin flow)
addProjectBtn.onclick = ()=>{
  const pass = prompt('Clave admin:'); if(pass!=='admin') return alert('Acceso denegado');
  const title = prompt('Nombre del proyecto:'); if(!title) return; const id = title.toLowerCase().replace(/\s+/g,'-'); state.projects.push({id, title, image:null, comments:[]}); state.active=id; saveState(); renderProjects(); render(); }

adminBtn.onclick = ()=>{ const pass = prompt('Clave admin:'); if(pass==='admin') alert('Modo admin activo'); else alert('Acceso denegado'); }

exportBtn.onclick = ()=>{
  const project = state.projects.find(x=>x.id===state.active); if(!project) return alert('Selecciona proyecto'); const data = JSON.stringify(project, null, 2); const w = window.open('','_blank'); w.document.body.innerHTML = `<pre style="white-space:pre-wrap">${escapeHtml(data)}</pre>`;
}

// initial load
loadState(); renderProjects(); render();

// expose for debugging
window._FH=state;