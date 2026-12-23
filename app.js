const mainAgent = { name: 'Nara', role: 'Nexora CS', badge: 'yellow' };

const questions = [
{ key: 'usaha', text: 'Halo! Saya Nara dari Nexora Studio. Apa nama usaha atau bisnis Anda?' },
{ key: 'jenis', text: 'Baik. Jenis aplikasi apa yang Anda inginkan? (Contoh: E-commerce, Kasir, Booking, dll)' },
{ key: 'fitur', text: 'Apa saja fitur utama yang wajib ada di aplikasi ini?' },
{ key: 'pengguna', text: 'Siapa target utama pengguna aplikasi ini?' },
{ key: 'gaya', text: 'Gaya tampilan seperti apa yang Anda inginkan? (Contoh: Minimalis, Brutalism, Modern, Colorful)' },
{ key: 'anggaran', text: 'Terakhir, berapa perkiraan anggaran untuk pengembangan project ini?' }
];

const recommendationBank = {
0: [
{ text: '1. Toko Kelontong Sembako Nusantara (Fokus suplai luar pulau)\n2. Grosir & Ekspedisi Lokal (Distribusi langsung)\nPilih nomor 1 atau 2?' },
{ text: '3. Kuliner & Oleh-Oleh Khas Daerah (Kirim antar pulau)\n4. Usaha Jasa Titip (Jastip) & Kurir Lokal\nPilih nomor 3 atau 4?' }
],
1: [
{ text: '1. Mobile App (Android/iOS) - Praktis untuk pelanggan di luar pulau.\n2. Web Responsive - Akses cepat tanpa install.\nPilih nomor 1 atau 2?' },
{ text: '3. Progressive Web App (PWA) - Gabungan web dan aplikasi mobile ringan.\n4. Portal Dashboard SaaS - Khusus manajemen stok grosir.\nPilih nomor 3 atau 4?' }
],
2: [
{ text: '1. Katalog Produk & Keranjang Belanja.\n2. Chat WhatsApp Langsung / Checkout Otomatis.\nPilih nomor 1 atau 2?' },
{ text: '3. Sistem Tracking Resi & Cek Ongkir Otomatis.\n4. Program Membership & Diskon Member.\nPilih nomor 3 atau 4?' }
],
3: [
{ text: '1. Pembeli langsung / End-user retail.\n2. Reseller / Agen grosir luar pulau.\nPilih nomor 1 atau 2?' },
{ text: '3. Distributor tunggal dan admin gudang.\n4. Masyarakat umum penikmat kuliner.\nPilih nomor 3 atau 4?' }
],
4: [
{ text: '1. Neubrutalism (Menarik, tegas, populer saat ini).\n2. Clean Minimalis (Profesional, bersih).\nPilih nomor 1 atau 2?' },
{ text: '3. Colorful & Playful (Ramah dan ceria).\n4. Dark Mode Corporate (Eksklusif dan elegan).\nPilih nomor 3 atau 4?' }
],
5: [
{ text: '1. Paket Standar (Rp 3jt - 5jt) - Cocok untuk peluncuran awal.\n2. Paket Kustom Lengkap (Rp 7jt - 10jt) - Fitur penuh & optimal.\nPilih nomor 1 atau 2?' },
{ text: '3. Paket Enterprise Skala Besar (> Rp 15jt) - Custom server & integrasi.\nPilih nomor 3?' }
]
};

let state = {
step: 0,
answers: {},
messages: [],
stage: 'curhat',
recIndices: {},
progress: 0
};

let historyList = [];

const chatBox = document.getElementById('chat-box');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const interactiveArea = document.getElementById('interactive-area');
const currentAgentIndicator = document.getElementById('current-agent-indicator');
const btnReset = document.getElementById('btn-reset');
const btnNewChat = document.getElementById('btn-new-chat');
const btnMic = document.getElementById('btn-mic');
const micStatus = document.getElementById('mic-status');
const historyPanel = document.getElementById('history-panel');
const historyUl = document.getElementById('history-list');
const progressBarFill = document.getElementById('progress-bar-fill');
const progressPercent = document.getElementById('progress-percent');

function init() {
loadStorage();
if (state.messages.length === 0) {
addAiMessage(mainAgent, questions[0].text);
} else {
renderAll();
}
updateStageUI();
updateProgressUI();
renderHistoryUI();
chatForm.addEventListener('submit', handleUserSubmit);
btnReset.addEventListener('click', resetApp);
btnNewChat.addEventListener('click', handleNewChatClick);
initSpeechRecognition();
}

function saveStorage() {
localStorage.setItem('nexora_state', JSON.stringify(state));
localStorage.setItem('nexora_history', JSON.stringify(historyList));
}

function loadStorage() {
const saved = localStorage.getItem('nexora_state');
if (saved) {
state = JSON.parse(saved);
if (!state.recIndices) state.recIndices = {};
if (state.progress === undefined) state.progress = Math.min(100, Math.round((state.step / questions.length) * 100));
}
const savedHist = localStorage.getItem('nexora_history');
if (savedHist) {
historyList = JSON.parse(savedHist);
}
}

function renderAll() {
chatBox.innerHTML = '';
state.messages.forEach(msg => {
appendMessageDOM(msg);
});
renderInteractiveControls();
updateStageUI();
updateProgressUI();
renderHistoryUI();
}

function appendMessageDOM(msg) {
const div = document.createElement('div');
div.className = `message ${msg.sender}`;
if (msg.sender === 'ai') {
div.innerHTML = `<span class="badge ${msg.agent.badge}">${msg.agent.name} (${msg.agent.role})</span><p>${msg.text}</p>`;
if (msg.htmlContent) {
div.innerHTML += msg.htmlContent;
}
} else {
div.innerHTML = `<p>${msg.text}</p>`;
}
chatBox.appendChild(div);
chatBox.scrollTop = chatBox.scrollHeight;
}

function addAiMessage(agent, text, htmlContent = '') {
const msg = { sender: 'ai', agent, text, htmlContent };
state.messages.push(msg);
appendMessageDOM(msg);
currentAgentIndicator.textContent = `${agent.name} (${agent.role})`;
currentAgentIndicator.className = `badge ${agent.badge}`;
saveStorage();
}

function addUserMessage(text) {
const msg = { sender: 'user', text };
state.messages.push(msg);
appendMessageDOM(msg);
saveStorage();
}

function handleUserSubmit(e) {
e.preventDefault();
const val = chatInput.value.trim();
if (!val) return;
chatInput.value = '';

addUserMessage(val);
processFlow(val);
}

function isRecommendationQuery(val) {
const lower = val.toLowerCase();
return lower.includes('rekomendasi') || lower.includes('saran') || lower.includes('bingung') || lower.includes('terserah') || lower.includes('minta') || lower.includes('apa ya') || lower.includes('yang lain') || lower.includes('masih ada');
}

function getNextRecommendation(stepIndex) {
if (!state.recIndices[stepIndex]) {
state.recIndices[stepIndex] = 0;
}
const list = recommendationBank[stepIndex] || [];
const idx = state.recIndices[stepIndex];
if (idx < list.length) {
state.recIndices[stepIndex]++;
return `Rekomendasi pilihan untuk Anda:\n${list[idx].text}`;
} else {
return `Itu adalah daftar pilihan terbaik yang kami sediakan untuk tahap ini. Silakan tentukan pilihan Anda atau ketik jawaban Anda sendiri.`;
}
}

function processFlow(val) {
if (state.stage === 'curhat') {
const currentQ = questions[state.step];
if (isRecommendationQuery(val)) {
const recText = getNextRecommendation(state.step);
addAiMessage(mainAgent, recText);
return; // Progress does not increase until user chooses
}

state.answers[currentQ.key] = val;
state.step++;
state.progress = Math.round((state.step / questions.length) * 100);
updateProgressUI();

if (state.step < questions.length) {
addAiMessage(mainAgent, questions[state.step].text);
} else {
state.stage = 'flowchart';
updateStageUI();
triggerFlowchartStage();
}
} else if (state.stage === 'flowchart-revisi') {
state.answers.revisiFlow = val;
state.stage = 'flowchart';
updateStageUI();
state.progress = 100;
updateProgressUI();
addAiMessage(mainAgent, `Baik, revisi dicatat: "${val}". Berikut flowchart yang diperbarui:`, getFlowchartHTML());
renderInteractiveControls();
} else if (state.stage === 'uiux-revisi') {
state.answers.revisiUI = val;
state.stage = 'uiux';
updateStageUI();
state.progress = 100;
updateProgressUI();
addAiMessage(mainAgent, `Revisi desain dicatat: "${val}". Berikut mockup UI/UX yang diperbarui:`, getUIUXHTML());
renderInteractiveControls();
}
saveStorage();
}

function triggerFlowchartStage() {
state.progress = 100;
updateProgressUI();
let summary = `Semua data terkumpul!\n- Usaha: ${state.answers.usaha}\n- Jenis: ${state.answers.jenis}\n- Fitur: ${state.answers.fitur}\n- Target: ${state.answers.pengguna}\n- Gaya: ${state.answers.gaya}\n- Anggaran: ${state.answers.anggaran}`;
addAiMessage(mainAgent, `Ringkasan kebutuhan diterima. Tim di belakang layar (Arya PM, Bima DA, Citra UI) menyusun rancangan alurnya.`);
addAiMessage(mainAgent, summary, getFlowchartHTML());
renderInteractiveControls();
}

function getFlowchartHTML() {
return `
<div class="flowchart-box">
<div class="fc-node">1. Buka Aplikasi (${state.answers.usaha || 'Usaha'})</div>
<div class="fc-arrow">↓</div>
<div class="fc-node">2. Menu Utama / Dashboard</div>
<div class="fc-arrow">↓</div>
<div class="fc-node">3. Fitur Utama: ${state.answers.fitur || 'Fitur'}</div>
<div class="fc-arrow">↓</div>
<div class="fc-node">4. Transaksi / Selesai</div>
</div>
`;
}

function renderInteractiveControls() {
interactiveArea.innerHTML = '';
if (state.stage === 'flowchart') {
const btnApprove = document.createElement('button');
btnApprove.className = 'btn-brutal yellow';
btnApprove.textContent = 'Setujui Flowchart';
btnApprove.onclick = () => approveFlowchart();

const btnRevise = document.createElement('button');
btnRevise.className = 'btn-brutal red';
btnRevise.textContent = 'Minta Revisi';
btnRevise.onclick = () => requestFlowchartRevision();

interactiveArea.appendChild(btnApprove);
interactiveArea.appendChild(btnRevise);
chatForm.style.display = 'flex';
} else if (state.stage === 'uiux') {
const btnApproveUI = document.createElement('button');
btnApproveUI.className = 'btn-brutal yellow';
btnApproveUI.textContent = 'Setujui Desain';
btnApproveUI.onclick = () => approveUI();

const btnReviseUI = document.createElement('button');
btnReviseUI.className = 'btn-brutal red';
btnReviseUI.textContent = 'Minta Revisi Desain';
btnReviseUI.onclick = () => requestUIRevision();

interactiveArea.appendChild(btnApproveUI);
interactiveArea.appendChild(btnReviseUI);
chatForm.style.display = 'flex';
} else if (state.stage === 'selesai') {
chatForm.style.display = 'none';
} else {
chatForm.style.display = 'flex';
}
}

function approveFlowchart() {
state.stage = 'uiux';
updateStageUI();
state.progress = 100;
updateProgressUI();
interactiveArea.innerHTML = '';
addAiMessage(mainAgent, `Flowchart disetujui! Citra (UI/UX Designer) menyiapkan mockup tampilan aplikasi dengan gaya "${state.answers.gaya || 'Neubrutalism'}":`, getUIUXHTML());
renderInteractiveControls();
saveStorage();
}

function requestFlowchartRevision() {
state.stage = 'flowchart-revisi';
interactiveArea.innerHTML = '';
chatForm.style.display = 'flex';
state.progress = 100;
updateProgressUI();
addAiMessage(mainAgent, `Bagian flowchart mana yang ingin diubah? Ketik di bawah.`);
}

function getUIUXHTML() {
return `
<div class="uiux-mockup">
<div class="mockup-screen">
<div class="mockup-header">${state.answers.usaha || 'Usaha'} - ${state.answers.gaya || 'Gaya'} Style</div>
<div class="mockup-body">
[ Halaman Utama ]<br>
Fitur: ${state.answers.fitur || '-'}<br>
Target: ${state.answers.pengguna || '-'}
</div>
</div>
</div>
`;
}

function approveUI() {
state.stage = 'selesai';
updateStageUI();
state.progress = 100;
updateProgressUI();
interactiveArea.innerHTML = '';
let finalSummary = `
<div class="summary-box">
<h3>Project Diterima!</h3>
<p><strong>Usaha:</strong> ${state.answers.usaha || '-'}</p>
<p><strong>Jenis:</strong> ${state.answers.jenis || '-'}</p>
<p><strong>Fitur:</strong> ${state.answers.fitur || '-'}</p>
<p><strong>Gaya:</strong> ${state.answers.gaya || '-'}</p>
<p><strong>Anggaran:</strong> ${state.answers.anggaran || '-'}</p>
</div>
`;
addAiMessage(mainAgent, `Semua tahap selesai. Tim Nexora Studio siap eksekusi project Anda!`, finalSummary);
renderInteractiveControls();

archiveCurrentChat();
saveStorage();
renderHistoryUI();
}

function requestUIRevision() {
state.stage = 'uiux-revisi';
interactiveArea.innerHTML = '';
chatForm.style.display = 'flex';
state.progress = 100;
updateProgressUI();
addAiMessage(mainAgent, `Bagian desain UI/UX mana yang ingin diubah? Ketik di bawah.`);
}

function updateStageUI() {
document.querySelectorAll('.stage-tracker li').forEach(li => li.classList.remove('active'));
if (state.stage === 'curhat' || state.stage === 'flowchart-revisi') {
document.getElementById('stage-curhat').classList.add('active');
} else if (state.stage === 'flowchart') {
document.getElementById('stage-flowchart').classList.add('active');
} else if (state.stage === 'uiux' || state.stage === 'uiux-revisi') {
document.getElementById('stage-uiux').classList.add('active');
} else if (state.stage === 'selesai') {
document.getElementById('stage-selesai').classList.add('active');
}
}

function updateProgressUI() {
if (state.progress === undefined) {
state.progress = Math.min(100, Math.round((state.step / questions.length) * 100));
}
progressBarFill.style.width = `${state.progress}%`;
progressPercent.textContent = `${state.progress}%`;
if (state.progress === 100) {
progressBarFill.style.backgroundColor = '#FFD23F';
} else {
progressBarFill.style.backgroundColor = '#88D498';
}
}

function archiveCurrentChat() {
if (state.messages.length > 0) {
const title = state.answers.usaha ? `Project: ${state.answers.usaha}` : `Chat ${new Date().toLocaleDateString()}`;
historyList.unshift({ title, messages: [...state.messages], answers: {...state.answers}, date: new Date().toLocaleTimeString() });
}
}

function handleNewChatClick() {
if (state.messages.length > 0) {
const confirmNew = confirm('Mulai percakapan baru? Percakapan saat ini akan diarsipkan ke riwayat.');
if (!confirmNew) return;
archiveCurrentChat();
}
state = { step: 0, answers: {}, messages: [], stage: 'curhat', recIndices: {}, progress: 0 };
chatBox.innerHTML = '';
interactiveArea.innerHTML = '';
chatForm.style.display = 'flex';
addAiMessage(mainAgent, questions[0].text);
updateStageUI();
updateProgressUI();
saveStorage();
renderHistoryUI();
}

function renderHistoryUI() {
if (historyList.length > 0) {
historyPanel.style.display = 'block';
historyUl.innerHTML = '';
historyList.forEach((item, idx) => {
const li = document.createElement('li');
li.className = 'history-item';
li.innerHTML = `<span>${item.title}</span> <small>${item.date}</small>`;
li.onclick = () => loadHistoryItem(idx);
historyUl.appendChild(li);
});
} else {
historyPanel.style.display = 'none';
}
}

function loadHistoryItem(idx) {
const item = historyList[idx];
if (item) {
state = { step: questions.length, answers: item.answers, messages: item.messages, stage: 'selesai', recIndices: {}, progress: 100 };
renderAll();
}
}

function resetApp() {
localStorage.removeItem('nexora_state');
state = { step: 0, answers: {}, messages: [], stage: 'curhat', recIndices: {}, progress: 0 };
chatBox.innerHTML = '';
interactiveArea.innerHTML = '';
chatForm.style.display = 'flex';
addAiMessage(mainAgent, questions[0].text);
updateStageUI();
updateProgressUI();
}

function initSpeechRecognition() {
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (!SpeechRecognition) {
btnMic.onclick = () => {
micStatus.style.display = 'block';
micStatus.textContent = 'Maaf, browser Anda tidak mendukung fitur suara (SpeechRecognition). Silakan ketik manual.';
};
return;
}

const recognition = new SpeechRecognition();
recognition.lang = 'id-ID';
recognition.interimResults = false;
recognition.maxAlternatives = 1;

btnMic.onclick = () => {
try {
recognition.start();
} catch (e) {
// already started
}
};

recognition.onstart = () => {
micStatus.style.display = 'block';
micStatus.textContent = 'Mendengarkan suara Anda (Bahasa Indonesia)... Silakan bicara.';
btnMic.classList.add('red');
};

recognition.onresult = (event) => {
const transcript = event.results[0][0].transcript;
chatInput.value = transcript;
micStatus.textContent = `Suara diterima: "${transcript}". Periksa teks di kolom atau langsung klik Kirim.`;
};

recognition.onerror = (event) => {
micStatus.style.display = 'block';
if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
micStatus.textContent = 'Izin mikrofon ditolak. Periksa pengaturan izin browser Anda atau ketik manual.';
} else {
micStatus.textContent = `Error mikrofon (${event.error}). Silakan ketik manual.`;
}
btnMic.classList.remove('red');
};

recognition.onend = () => {
btnMic.classList.remove('red');
};
}

init();
