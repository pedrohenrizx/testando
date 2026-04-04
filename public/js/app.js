let isLoginMode = true;
let chartInstance = null;
let activityInterval = null;

function toggleAuthMode() {
    isLoginMode = !isLoginMode;
    document.getElementById('auth-title').innerText = isLoginMode ? 'Login' : 'Registro';

    // Update button text and span
    const btnSpan = document.getElementById('auth-btn-text');
    btnSpan.innerText = isLoginMode ? 'Entrar' : 'Registrar';

    document.getElementById('auth-toggle-text').innerHTML = isLoginMode
        ? 'Não tem uma conta? <a href="#" class="link link-primary" onclick="toggleAuthMode()">Registre-se</a>'
        : 'Já tem uma conta? <a href="#" class="link link-primary" onclick="toggleAuthMode()">Faça login</a>';
    document.getElementById('auth-error').classList.add('hidden');
}

async function submitAuth() {
    const username = document.getElementById('auth-username').value;
    const password = document.getElementById('auth-password').value;
    const errorDiv = document.getElementById('auth-error');
    const authBtn = document.getElementById('auth-btn');
    const authSpinner = document.getElementById('auth-spinner');

    if (!username || !password) {
        errorDiv.innerText = 'Preencha todos os campos.';
        errorDiv.classList.remove('hidden');
        return;
    }

    // Set loading state
    authBtn.disabled = true;
    authSpinner.classList.remove('hidden');

    const endpoint = isLoginMode ? '/api/login' : '/api/register';

    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (response.ok) {
            errorDiv.classList.add('hidden');
            document.getElementById('auth-username').value = '';
            document.getElementById('auth-password').value = '';
            checkAuth();
        } else {
            errorDiv.innerText = data.error || 'Ocorreu um erro.';
            errorDiv.classList.remove('hidden');
        }
    } catch (error) {
        errorDiv.innerText = 'Erro de conexão.';
        errorDiv.classList.remove('hidden');
    } finally {
        // Reset loading state
        authBtn.disabled = false;
        authSpinner.classList.add('hidden');
    }
}

async function logout() {
    await fetch('/api/logout', { method: 'POST' });
    if (activityInterval) clearInterval(activityInterval);
    showView('auth-view');
}

async function checkAuth() {
    try {
        const res = await fetch('/api/me');
        if (res.ok) {
            const data = await res.json();
            document.getElementById('welcome-text').innerText = `Olá, ${data.username}`;
            showView('dashboard-view');
            loadDashboardData();
        } else {
            if (document.getElementById('dashboard-view').classList.contains('active')) {
                // Session expired while on dashboard
                showView('auth-view');
            }
            showView('auth-view');
        }
    } catch (err) {
        showView('auth-view');
    }
}

function showView(viewId) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById(viewId).classList.add('active');
}

async function loadDashboardData() {
    loadSalesData();
    loadActivityData();
    if (activityInterval) clearInterval(activityInterval);
    activityInterval = setInterval(async () => {
        const res = await fetch('/api/me'); // Check if still authenticated
        if (!res.ok) {
            clearInterval(activityInterval);
            showView('auth-view');
            return;
        }
        loadActivityData();
    }, 10000); // Update every 10s
}

async function loadActivityData() {
    try {
        const res = await fetch('/api/user-activity');
        if (res.ok) {
            const data = await res.json();
            document.getElementById('stat-access-count').innerText = data.accessCount;
            document.getElementById('stat-time-spent').innerText = data.timeSpent;
        }
    } catch(e) { console.error(e); }
}

async function loadSalesData() {
    try {
        const res = await fetch('/api/sales');
        if (res.ok) {
            const sales = await res.json();
            renderTable(sales);
            renderChart(sales);
        }
    } catch(e) { console.error(e); }
}

function renderTable(sales) {
    const tbody = document.getElementById('sales-table-body');
    tbody.innerHTML = sales.map(s => `
        <tr>
            <td>${s.id}</td>
            <td>${s.data}</td>
            <td>R$ ${s.valor.toFixed(2)}</td>
            <td>${s.quantidade}</td>
        </tr>
    `).join('');
}

function renderChart(sales) {
    const ctx = document.getElementById('salesChart').getContext('2d');

    if (chartInstance) {
        chartInstance.destroy();
    }

    chartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: sales.map(s => s.data),
            datasets: [{
                label: 'Valor de Vendas (R$)',
                data: sales.map(s => s.valor),
                backgroundColor: 'rgba(79, 70, 229, 0.5)',
                borderColor: 'rgb(79, 70, 229)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true }
            }
        }
    });
}

// Initialize
checkAuth();
