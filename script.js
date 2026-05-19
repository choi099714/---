/* ============================================================
   script.js — 업무 종합 대시보드 로직
   ============================================================ */

/* ---------- 초기 데이터 ---------- */
let todos = [
  { id: 1, text: '주간 보고서 작성',       priority: 'high', due: '2025-05-22', done: false },
  { id: 2, text: '팀 미팅 자료 준비',       priority: 'mid',  due: '2025-05-21', done: false },
  { id: 3, text: '이메일 회신',             priority: 'low',  due: '2025-05-20', done: true  },
  { id: 4, text: '코드 리뷰 검토',          priority: 'high', due: '2025-05-23', done: false },
  { id: 5, text: '디자인 시안 확인',        priority: 'mid',  due: '2025-05-24', done: false },
];

let projects = [
  { id: 1, name: '대시보드 개발',      status: 'inprogress', progress: 70 },
  { id: 2, name: '모바일 앱 기획',     status: 'pending',    progress: 30 },
  { id: 3, name: 'API 서버 구축',      status: 'done',       progress: 100 },
  { id: 4, name: 'UI 리뉴얼 프로젝트', status: 'inprogress', progress: 45 },
];

let schedules = [
  { date: getTodayStr(0), title: '팀 스탠드업 미팅' },
  { date: getTodayStr(1), title: '클라이언트 발표' },
  { date: getTodayStr(2), title: '스프린트 계획 회의' },
  { date: getTodayStr(3), title: '코드 리뷰 세션' },
  { date: getTodayStr(5), title: '분기 성과 보고' },
];

let currentFilter = 'all';
let calYear, calMonth;
let nextTodoId = 10;
let nextProjId = 10;

/* ---------- 유틸 ---------- */
function getTodayStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function padZ(n) { return String(n).padStart(2, '0'); }

/* ---------- 시계 ---------- */
function updateClock() {
  const now = new Date();
  document.getElementById('clock').textContent =
    `${padZ(now.getHours())}:${padZ(now.getMinutes())}:${padZ(now.getSeconds())}`;
  document.getElementById('today-date').textContent =
    `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일 ` +
    ['일','월','화','수','목','금','토'][now.getDay()] + '요일';
}

/* ---------- 요약 카드 ---------- */
function updateSummaryCards() {
  document.getElementById('count-inprogress').textContent =
    projects.filter(p => p.status === 'inprogress').length;
  document.getElementById('count-pending').textContent =
    projects.filter(p => p.status === 'pending').length;
  document.getElementById('count-done').textContent =
    projects.filter(p => p.status === 'done').length;
}

/* ---------- 할 일 목록 ---------- */
function renderTodos() {
  const list = document.getElementById('todo-list');
  let filtered = currentFilter === 'all'
    ? todos
    : todos.filter(t => t.priority === currentFilter);
  filtered = [...filtered].sort((a, b) => {
    const order = { high: 0, mid: 1, low: 2 };
    return order[a.priority] - order[b.priority];
  });

  list.innerHTML = filtered.map(t => `
    <li class="todo-item priority-${t.priority} ${t.done ? 'done-item' : ''}" data-id="${t.id}">
      <input type="checkbox" class="todo-cb" ${t.done ? 'checked' : ''}
        onchange="toggleTodo(${t.id})" />
      <span class="todo-text">${escapeHtml(t.text)}</span>
      ${priorityBadge(t.priority)}
      <span class="todo-due">${t.due || ''}</span>
      <button class="todo-delete" onclick="deleteTodo(${t.id})">✕</button>
    </li>
  `).join('');
}

function priorityBadge(p) {
  const map = {
    high: ['badge-high', '🔴 높음'],
    mid:  ['badge-mid',  '🟢 보통'],
    low:  ['badge-low',  '🟤 낮음'],
  };
  const [cls, label] = map[p];
  return `<span class="badge ${cls}">${label}</span>`;
}

function toggleTodo(id) {
  const t = todos.find(x => x.id === id);
  if (t) t.done = !t.done;
  renderTodos();
  updateStats();
}

function deleteTodo(id) {
  todos = todos.filter(x => x.id !== id);
  renderTodos();
  updateStats();
  renderBarChart();
}

function filterTodos(btn, filter) {
  currentFilter = filter;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderTodos();
}

function openTodoModal() {
  document.getElementById('todo-title').value = '';
  document.getElementById('todo-priority').value = 'mid';
  document.getElementById('todo-due').value = getTodayStr();
  document.getElementById('todo-modal').classList.add('open');
}

function addTodo() {
  const title = document.getElementById('todo-title').value.trim();
  if (!title) return;
  todos.push({
    id: nextTodoId++,
    text: title,
    priority: document.getElementById('todo-priority').value,
    due: document.getElementById('todo-due').value,
    done: false,
  });
  closeModal('todo-modal');
  renderTodos();
  updateStats();
  renderBarChart();
  renderDonut();
}

/* ---------- 캘린더 ---------- */
function renderCalendar() {
  const today = new Date();
  const title = `${calYear}년 ${calMonth + 1}월`;
  document.getElementById('cal-title').textContent = title;

  const firstDay = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const todayStr = getTodayStr(0);

  const scheduleDates = new Set(schedules.map(s => s.date));

  let html = '';
  for (let i = 0; i < firstDay; i++) {
    const prevDate = new Date(calYear, calMonth, -firstDay + i + 1);
    html += `<div class="cal-day other-month">${prevDate.getDate()}</div>`;
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${calYear}-${padZ(calMonth + 1)}-${padZ(d)}`;
    const isToday = dateStr === todayStr;
    const hasEvent = scheduleDates.has(dateStr);
    html += `<div class="cal-day ${isToday ? 'today' : ''} ${hasEvent ? 'has-event' : ''}"
              onclick="showDaySchedule('${dateStr}')">${d}</div>`;
  }

  document.getElementById('cal-days').innerHTML = html;
  renderScheduleList();
}

function renderScheduleList() {
  const list = document.getElementById('schedule-list');
  const upcoming = schedules
    .filter(s => s.date >= getTodayStr(0))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);

  list.innerHTML = upcoming.map(s => `
    <div class="schedule-item">
      <span class="schedule-date">${s.date}</span>
      <span>${escapeHtml(s.title)}</span>
    </div>
  `).join('') || '<div style="color:var(--text-muted);font-size:.8rem;padding:8px">예정된 일정이 없습니다</div>';
}

function showDaySchedule(dateStr) {
  const list = document.getElementById('schedule-list');
  const items = schedules.filter(s => s.date === dateStr);
  if (!items.length) return;
  list.innerHTML = items.map(s => `
    <div class="schedule-item">
      <span class="schedule-date">${s.date}</span>
      <span>${escapeHtml(s.title)}</span>
    </div>
  `).join('');
}

function changeMonth(delta) {
  calMonth += delta;
  if (calMonth > 11) { calMonth = 0; calYear++; }
  if (calMonth < 0)  { calMonth = 11; calYear--; }
  renderCalendar();
}

/* ---------- 프로젝트 ---------- */
function renderProjects() {
  const list = document.getElementById('project-list');
  const statusLabel = { inprogress: '진행 중', pending: '보류', done: '완료' };
  list.innerHTML = projects.map(p => `
    <div class="project-item proj-${p.status}">
      <div class="project-top">
        <span class="project-name">${escapeHtml(p.name)}</span>
        <div style="display:flex;align-items:center;gap:8px">
          <span class="status-box status-${p.status}">${statusLabel[p.status]}</span>
          <button class="project-delete" onclick="deleteProject(${p.id})">✕</button>
        </div>
      </div>
      <div class="project-progress-bar">
        <div class="project-progress-fill" style="width:${p.progress}%"></div>
      </div>
      <div class="project-meta">
        <span>진행률</span>
        <span style="font-family:var(--font-mono);font-weight:700">${p.progress}%</span>
      </div>
    </div>
  `).join('');
}

function deleteProject(id) {
  projects = projects.filter(p => p.id !== id);
  renderProjects();
  updateSummaryCards();
  updateStats();
  renderDonut();
}

function openProjectModal() {
  document.getElementById('proj-name').value = '';
  document.getElementById('proj-status').value = 'inprogress';
  document.getElementById('proj-progress').value = '0';
  document.getElementById('project-modal').classList.add('open');
}

function addProject() {
  const name = document.getElementById('proj-name').value.trim();
  if (!name) return;
  const progress = Math.min(100, Math.max(0, parseInt(document.getElementById('proj-progress').value) || 0));
  projects.push({
    id: nextProjId++,
    name,
    status: document.getElementById('proj-status').value,
    progress,
  });
  closeModal('project-modal');
  renderProjects();
  updateSummaryCards();
  updateStats();
  renderDonut();
}

/* ---------- 통계 ---------- */
function updateStats() {
  document.getElementById('stat-total').textContent = todos.length;
  document.getElementById('stat-done-todo').textContent = todos.filter(t => t.done).length;
  document.getElementById('stat-projects').textContent = projects.length;
  document.getElementById('stat-done-proj').textContent = projects.filter(p => p.status === 'done').length;
}

/* ---------- 막대 차트 ---------- */
function renderBarChart() {
  const highCount = todos.filter(t => t.priority === 'high').length;
  const midCount  = todos.filter(t => t.priority === 'mid').length;
  const lowCount  = todos.filter(t => t.priority === 'low').length;
  const total = todos.length || 1;

  document.getElementById('bar-chart').innerHTML = `
    <div class="bar-row">
      <span class="bar-label">🔴 높음</span>
      <div class="bar-track"><div class="bar-fill high" style="width:${(highCount/total*100).toFixed(1)}%"></div></div>
      <span class="bar-count">${highCount}</span>
    </div>
    <div class="bar-row">
      <span class="bar-label">🟢 보통</span>
      <div class="bar-track"><div class="bar-fill mid" style="width:${(midCount/total*100).toFixed(1)}%"></div></div>
      <span class="bar-count">${midCount}</span>
    </div>
    <div class="bar-row">
      <span class="bar-label">🟤 낮음</span>
      <div class="bar-track"><div class="bar-fill low" style="width:${(lowCount/total*100).toFixed(1)}%"></div></div>
      <span class="bar-count">${lowCount}</span>
    </div>
  `;
}

/* ---------- 도넛 차트 ---------- */
function renderDonut() {
  const counts = {
    inprogress: projects.filter(p => p.status === 'inprogress').length,
    pending:    projects.filter(p => p.status === 'pending').length,
    done:       projects.filter(p => p.status === 'done').length,
  };
  const colors = { inprogress: '#3b82f6', pending: '#eab308', done: '#84cc16' };
  const labels = { inprogress: '진행 중', pending: '보류', done: '완료' };
  const total = Object.values(counts).reduce((a, b) => a + b, 0) || 1;

  const canvas = document.getElementById('donut-canvas');
  const ctx = canvas.getContext('2d');
  const cx = 90, cy = 90, r = 70, inner = 44;

  ctx.clearRect(0, 0, 180, 180);

  let startAngle = -Math.PI / 2;
  const segments = Object.entries(counts).filter(([, v]) => v > 0);

  if (segments.length === 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#2a2f42';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, inner, 0, Math.PI * 2);
    ctx.fillStyle = '#181c27';
    ctx.fill();
  } else {
    segments.forEach(([key, val]) => {
      const angle = (val / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, startAngle, startAngle + angle);
      ctx.closePath();
      ctx.fillStyle = colors[key];
      ctx.fill();
      startAngle += angle;
    });
    // inner hole
    ctx.beginPath();
    ctx.arc(cx, cy, inner, 0, Math.PI * 2);
    ctx.fillStyle = '#181c27';
    ctx.fill();
    // center text
    ctx.fillStyle = '#e8eaf0';
    ctx.font = 'bold 22px Space Mono, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(total, cx, cy);
  }

  // Legend
  document.getElementById('donut-legend').innerHTML = Object.entries(counts).map(([key, val]) => `
    <div class="donut-legend-item">
      <span class="donut-dot" style="background:${colors[key]}"></span>
      <span>${labels[key]}: <strong>${val}</strong></span>
    </div>
  `).join('');
}

/* ---------- 모달 ---------- */
function closeModal(id) {
  document.getElementById(id).classList.remove('open');
}

/* ---------- XSS 방지 ---------- */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ---------- 초기화 ---------- */
function init() {
  const now = new Date();
  calYear = now.getFullYear();
  calMonth = now.getMonth();

  updateClock();
  setInterval(updateClock, 1000);

  updateSummaryCards();
  renderTodos();
  renderCalendar();
  renderProjects();
  updateStats();
  renderBarChart();
  renderDonut();
}

document.addEventListener('DOMContentLoaded', init);
