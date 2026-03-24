const fs = require('fs');
const jsdom = require('jsdom');
const { JSDOM } = jsdom;

const html = fs.readFileSync('index.html', 'utf8');
const dom = new JSDOM(html);
const document = dom.window.document;

// Original function
function navigateToOriginal(viewId) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById(`view-${viewId}`).classList.add('active');

    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('text-indigo-600', 'bg-indigo-50');
        item.classList.add('text-slate-400');
    });

    const activeBtn = Array.from(document.querySelectorAll('.nav-item')).find(btn => btn.getAttribute('onclick').includes(viewId));
    if (activeBtn) {
        activeBtn.classList.add('text-indigo-600', 'bg-indigo-50');
        activeBtn.classList.remove('text-slate-400');
    }
}

// Caching variables for optimized version
const views = document.querySelectorAll('.view');
const navItems = document.querySelectorAll('.nav-item');

function navigateToOptimized(viewId) {
    views.forEach(v => v.classList.remove('active'));
    document.getElementById(`view-${viewId}`).classList.add('active');

    navItems.forEach(item => {
        item.classList.remove('text-indigo-600', 'bg-indigo-50');
        item.classList.add('text-slate-400');
    });

    const activeBtn = Array.from(navItems).find(btn => btn.getAttribute('onclick').includes(viewId));
    if (activeBtn) {
        activeBtn.classList.add('text-indigo-600', 'bg-indigo-50');
        activeBtn.classList.remove('text-slate-400');
    }
}

const N = 10000;
const viewsIds = ['dashboard', 'energy', 'tasks', 'profile'];

const startOriginal = process.hrtime.bigint();
for (let i = 0; i < N; i++) {
    navigateToOriginal(viewsIds[i % viewsIds.length]);
}
const endOriginal = process.hrtime.bigint();

const startOptimized = process.hrtime.bigint();
for (let i = 0; i < N; i++) {
    navigateToOptimized(viewsIds[i % viewsIds.length]);
}
const endOptimized = process.hrtime.bigint();

const originalMs = Number(endOriginal - startOriginal) / 1000000;
const optimizedMs = Number(endOptimized - startOptimized) / 1000000;

console.log(`Original: ${originalMs.toFixed(2)} ms`);
console.log(`Optimized: ${optimizedMs.toFixed(2)} ms`);
console.log(`Improvement: ${((originalMs - optimizedMs) / originalMs * 100).toFixed(2)}%`);
