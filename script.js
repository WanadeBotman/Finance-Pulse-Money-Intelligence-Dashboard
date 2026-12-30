// ─── DATA ────────────────────────────────────────────────
let transactions = JSON.parse(localStorage.getItem('financeTransactions')) || [];
let budgets = JSON.parse(localStorage.getItem('financeBudgets')) || {};
let savingsGoals = JSON.parse(localStorage.getItem('financeSavingsGoals')) || [];
let currentMonth = new Date();
let recurringTransactions = JSON.parse(localStorage.getItem('financeRecurring')) || [];
let charts = {};

// ─── SAMPLE DATA ─────────────────────────────────────────
// Loaded once, on a first visit, so the dashboard has something to show.
// Six months of a plausible budget, dated relative to today.
function seedSampleData() {
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = new Date();
  const list = [];
  for (let m = 5; m >= 0; m--) {
    const base = new Date(today.getFullYear(), today.getMonth() - m, 1);
    const last = m === 0 ? today.getDate() : new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
    const on = (day, amount, category, type, note) => {
      if (day > last) return;
      list.push({ date: iso(new Date(base.getFullYear(), base.getMonth(), day)), amount: Math.round(amount * 100) / 100, category, type, note });
    };
    on(1, 28500, 'Income', 'income', 'Salary');
    if (m % 2 === 0) on(14, 1800 + Math.round(rand() * 1400), 'Income', 'income', 'Freelance website');
    on(1, 8200, 'Bills', 'expense', 'Rent');
    on(3, 649, 'Bills', 'expense', 'Fibre internet');
    on(5, 1150 + Math.round(rand() * 400), 'Bills', 'expense', 'Electricity');
    on(2, 399, 'Health', 'expense', 'Gym membership');
    on(6, 199, 'Entertainment', 'expense', 'Streaming');
    [4, 11, 18, 25].forEach(d => on(d, 820 + rand() * 520, 'Food', 'expense', 'Groceries'));
    [8, 22].forEach(d => on(d, 180 + rand() * 260, 'Food', 'expense', 'Eating out'));
    [7, 21].forEach(d => on(d, 650 + rand() * 250, 'Transport', 'expense', 'Fuel'));
    on(16, 120 + rand() * 180, 'Transport', 'expense', 'Uber');
    on(19, 300 + rand() * 1600, 'Shopping', 'expense', m === 0 ? 'Holiday gifts' : 'Clothes');
    if (rand() > 0.5) on(27, 250 + rand() * 300, 'Health', 'expense', 'Pharmacy');
    on(26, 150 + rand() * 250, 'Entertainment', 'expense', 'Cinema');
  }
  transactions = list.sort((a, b) => a.date.localeCompare(b.date));
  budgets = { Food: 5200, Transport: 2000, Shopping: 1500, Entertainment: 800 };
  savingsGoals = [
    { name: 'Emergency fund', targetAmount: 30000, currentAmount: 18400, created: new Date().toISOString() },
    { name: 'December holiday', targetAmount: 12000, currentAmount: 7900, created: new Date().toISOString() }
  ];
  localStorage.setItem('financeSeeded', '1');
  saveData();
}

// Chart colours follow the light or dark theme
function chartTheme() {
  const css = getComputedStyle(document.body);
  const v = name => css.getPropertyValue(name).trim();
  return { text: v('--text-2'), muted: v('--text-3'), line: v('--line'), accent: v('--accent'), bad: v('--bad'), surface: v('--surface'),
    series: [1, 2, 3, 4, 5, 6, 7, 8].map(i => v('--c' + i)), good: v('--good'),
    cat: { Bills: v('--c1'), Food: v('--c2'), Transport: v('--c3'), Shopping: v('--c4'), Entertainment: v('--c5'), Health: v('--c6'), Other: v('--c7'), Income: v('--good') } };
}

// ─── DOM ELEMENTS ────────────────────────────────────────
const form          = document.getElementById('transactionForm');
const balanceEl     = document.getElementById('balance');
const healthEl      = document.getElementById('healthScore');
const healthLabel   = document.getElementById('healthLabel');
const monthSpending = document.getElementById('monthSpending');
const recentList    = document.getElementById('recentList');
const categoryBars  = document.getElementById('categoryBars');
const insightsList  = document.getElementById('insights');
const savingsRateEl = document.getElementById('savingsRate');
const analyticsGrid = document.getElementById('analyticsGrid');
const darkModeBtn   = document.getElementById('darkModeToggle');
const prevMonthBtn  = document.getElementById('prevMonth');
const nextMonthBtn  = document.getElementById('nextMonth');
const monthDisplay  = document.getElementById('currentMonth');
const exportCSVBtn  = document.getElementById('exportCSV');
const exportPDFBtn  = document.getElementById('exportPDF');
const searchInput   = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const typeFilter    = document.getElementById('typeFilter');
const clearFiltersBtn = document.getElementById('clearFilters');
const editModal     = document.getElementById('editModal');
const importModal   = document.getElementById('importModal');

const fmt = n => 'R\u00a0' + n.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmt0 = n => 'R\u00a0' + Math.round(n).toLocaleString('en-ZA');

// ─── UTILITIES ───────────────────────────────────────────
function saveData() {
  localStorage.setItem('financeTransactions', JSON.stringify(transactions));
  localStorage.setItem('financeBudgets', JSON.stringify(budgets));
  localStorage.setItem('financeSavingsGoals', JSON.stringify(savingsGoals));
  localStorage.setItem('financeRecurring', JSON.stringify(recurringTransactions));
}

function getCurrentMonthKey() {
  return `${currentMonth.getFullYear()}-${String(currentMonth.getMonth()+1).padStart(2,'0')}`;
}

function getThisMonthTransactions() {
  const key = getCurrentMonthKey();
  return transactions.filter(t => t.date.startsWith(key));
}

function getMonthTransactions(monthKey) {
  return transactions.filter(t => t.date.startsWith(monthKey));
}

function calculateTotals(monthKey = null) {
  const thisMonth = monthKey ? getMonthTransactions(monthKey) : getThisMonthTransactions();

  let income  = 0;
  let expense = 0;
  const byCategory = {};

  thisMonth.forEach(t => {
    if (t.type === 'income') {
      income += t.amount;
    } else {
      expense += t.amount;
      byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;
    }
  });

  const balance = income - expense;

  // Budget health score
  let health = 100;
  if (income > 0) {
    if (expense > income * 0.9) health -= 40;
    if (expense > income)       health -= 35;
    if (expense > income * 1.3) health -= 30;
  }
  health = Math.max(0, Math.min(100, Math.round(health)));

  const savingsRate = income > 0 ? Math.round((balance / income) * 100) : 0;

  return { balance, income, expense, byCategory, health, savingsRate };
}

function getLast6Months() {
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const date = new Date(currentMonth);
    date.setMonth(date.getMonth() - i);
    const key = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`;
    const totals = calculateTotals(key);
    months.push({ key, ...totals });
  }
  return months;
}

function updateUI() {
  const { balance, income, expense, byCategory, health, savingsRate } = calculateTotals();

  // Update header month display
  const monthName = currentMonth.toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
  monthDisplay.textContent = monthName;

  // Balance
  balanceEl.textContent = `${fmt(balance)}`;
  balanceEl.className = 'big-number ' + (balance >= 0 ? '' : 'negative');

  // Health score
  healthEl.textContent = health + '%';
  healthEl.className = 'big-number';
  if      (health < 50) healthEl.classList.add('negative');
  else if (health < 75) healthEl.classList.add('warning');
  healthLabel.textContent = health >= 85 ? "Healthy" : health >= 65 ? "Moderate" : "Needs Attention";

  // Month spending
  monthSpending.textContent = `${fmt(expense)}`;

  // Savings rate
  savingsRateEl.textContent = savingsRate + '%';
  savingsRateEl.className = 'big-number ' + (savingsRate >= 0 ? '' : 'negative');

  // Recent transactions (last 12)
  const filteredTransactions = getFilteredTransactions();
  recentList.innerHTML = filteredTransactions
    .slice(-12)
    .reverse()
    .map(t => `
      <div class="transaction-item" role="button" tabindex="0" onclick="editTransaction(${transactions.indexOf(t)})" onkeydown="if(event.key==='Enter')editTransaction(${transactions.indexOf(t)})">
        <span class="tx-date">${new Date(t.date + 'T00:00').toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' })}</span>
        <span class="tx-note">${t.note || t.category}</span>
        <span class="tx-cat"><i class="cat-dot cat-${t.category.toLowerCase()}"></i>${t.category}</span>
        <span class="tx-amt ${t.type}">${t.type === 'income' ? '+' : '−'}${fmt(t.amount)}</span>
      </div>
    `).join('');

  // Category bars
  const totalExpense = expense || 1;
  const sortedCats = Object.entries(byCategory)
    .sort((a,b) => b[1] - a[1])
    .slice(0,6);

  categoryBars.innerHTML = sortedCats.map(([cat, amt]) => {
    const pct = (amt / totalExpense * 100).toFixed(1);
    return `
      <div class="bar-item">
        <div class="bar-label">${cat}</div>
        <div class="bar-wrapper">
          <div class="bar-fill" style="width: ${pct}%"></div>
        </div>
        <div style="width:70px;text-align:right;font-weight:500">
          ${fmt0(amt)}
        </div>
      </div>
    `;
  }).join('');

  // Update charts
  updateCharts(byCategory, income, expense);

  // Update analytics
  updateAnalytics(income, expense, byCategory);

  // Update budgets display
  updateBudgetsDisplay(byCategory);

  // Insights
  const insightItems = [];

  if (expense > 0) {
    const topCat = sortedCats[0] || ['',0];
    insightItems.push(`Your biggest spending category this month is <strong>${topCat[0]}</strong> (${fmt0(topCat[1])})`);
  }

  if (health < 60) {
    insightItems.push("You're spending more than you earn this month. Consider reviewing subscriptions and discretionary spending.");
  } else if (health < 80) {
    insightItems.push("You're close to your limit. Try to keep remaining expenses low for the rest of the month.");
  } else {
    insightItems.push("Good job! Your finances are in a healthy position this month.");
  }

  // Budget warnings
  Object.entries(budgets).forEach(([cat, limit]) => {
    const spent = byCategory[cat] || 0;
    if (spent > limit * 0.8) {
      insightItems.push(`<strong>${cat}</strong>: You've spent ${fmt0(spent)}/${limit} (${(spent/limit*100).toFixed(0)}%)`);
    }
  });

  insightsList.innerHTML = insightItems.map(txt => `<li>${txt}</li>`).join('');
}

function getFilteredTransactions() {
  const search = searchInput.value.toLowerCase();
  const category = categoryFilter.value;
  const type = typeFilter.value;
  const monthKey = getCurrentMonthKey();

  return transactions.filter(t => {
    const matchesMonth = t.date.startsWith(monthKey);
    const matchesSearch = !search || t.note.toLowerCase().includes(search) || t.category.toLowerCase().includes(search);
    const matchesCategory = !category || t.category === category;
    const matchesType = !type || t.type === type;
    
    return matchesMonth && matchesSearch && matchesCategory && matchesType;
  });
}

function updateCharts(byCategory, income, expense) {
  // Pie Chart
  const ctx1 = document.getElementById('pieChart');
  if (!ctx1) return;

  if (charts.pie) charts.pie.destroy();
  
  const cats = Object.keys(byCategory);
  const values = Object.values(byCategory);
  
  const th = chartTheme();
  Chart.defaults.font.family = "'Geist', system-ui, sans-serif";
  Chart.defaults.font.size = 12;
  Chart.defaults.color = th.muted;
  const money = v => 'R ' + Math.round(v).toLocaleString('en-ZA');
  const grid = { color: th.line, drawTicks: false };
  const tooltip = { backgroundColor: th.surface, titleColor: th.text, bodyColor: th.text, borderColor: th.line, borderWidth: 1, padding: 10, cornerRadius: 8, boxPadding: 4, callbacks: { label: c => ` ${c.dataset.label || c.label}: ${money(c.parsed.y ?? c.parsed.x ?? c.parsed)}` } };

  charts.pie = new Chart(ctx1, {
    type: 'doughnut',
    data: {
      labels: cats,
      datasets: [{
        data: values,
        backgroundColor: cats.map(c => th.cat[c] || th.muted),
        borderColor: th.surface,
        borderWidth: 3,
        hoverOffset: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      plugins: {
        legend: { position: 'right', labels: { usePointStyle: true, pointStyle: 'circle', boxWidth: 8, padding: 12, color: th.text } },
        tooltip: { ...tooltip, callbacks: { label: c => ` ${c.label}: ${money(c.parsed)}` } }
      }
    }
  });

  // Income vs Expense Chart
  const ctx2 = document.getElementById('incomeExpenseChart');
  if (charts.incomeExpense) charts.incomeExpense.destroy();

  charts.incomeExpense = new Chart(ctx2, {
    type: 'bar',
    data: {
      labels: ['Income', 'Expense'],
      datasets: [{
        label: 'Amount (R)',
        data: [income, expense],
        backgroundColor: [th.good, th.bad],
        borderRadius: 8,
        barThickness: 36
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y',
      plugins: { legend: { display: false }, tooltip: { ...tooltip, callbacks: { label: c => ` ${money(c.parsed.x)}` } } },
      scales: {
        x: { beginAtZero: true, grid, border: { display: false }, ticks: { padding: 8, maxTicksLimit: 5, maxRotation: 0, callback: v => money(v) } },
        y: { grid: { display: false }, border: { display: false }, ticks: { color: th.text, padding: 8 } }
      }
    }
  });

  // Trend Chart (Last 6 months)
  const ctx3 = document.getElementById('trendChart');
  if (charts.trend) charts.trend.destroy();

  const last6 = getLast6Months();
  const monthLabels = last6.map(m => new Date(m.key + '-01T00:00').toLocaleDateString('en-US', { month: 'short' }));

  charts.trend = new Chart(ctx3, {
    type: 'line',
    data: {
      labels: monthLabels,
      datasets: [
        {
          label: 'Income',
          data: last6.map(m => m.income),
          borderColor: th.good,
          backgroundColor: th.good + '1c',
          fill: true,
          borderWidth: 2,
          pointRadius: 0,
          pointHoverRadius: 5,
          tension: 0.35
        },
        {
          label: 'Expense',
          data: last6.map(m => m.expense),
          borderColor: th.bad,
          backgroundColor: 'transparent',
          borderWidth: 2,
          borderDash: [5, 4],
          pointRadius: 0,
          pointHoverRadius: 5,
          tension: 0.35
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { position: 'top', align: 'end', labels: { usePointStyle: true, pointStyle: 'line', boxWidth: 18, color: th.text } },
        tooltip
      },
      scales: {
        x: { grid: { display: false }, border: { display: false }, ticks: { padding: 8 } },
        y: { beginAtZero: true, grid, border: { display: false }, ticks: { padding: 10, maxTicksLimit: 5, callback: v => money(v) } }
      }
    }
  });
}

function updateAnalytics(income, expense, byCategory) {
  const totalSpent = expense;
  const topCategory = Object.entries(byCategory).sort((a,b) => b[1] - a[1])[0] || ['N/A', 0];
  const avgExpense = Object.values(byCategory).length > 0 ? totalSpent / Object.values(byCategory).length : 0;
  const maxExpense = Math.max(...Object.values(byCategory), 0);
  const minExpense = Math.min(...Object.values(byCategory).filter(v => v > 0), Infinity);

  analyticsGrid.innerHTML = `
    <div class="analytics-item">
      <h4>Total Spending</h4>
      <div class="analytics-value">${fmt0(totalSpent)}</div>
    </div>
    <div class="analytics-item">
      <h4>Top Category</h4>
      <div class="analytics-value">${topCategory[0]}</div>
      <small>${fmt0(topCategory[1])}</small>
    </div>
    <div class="analytics-item">
      <h4>Average / Category</h4>
      <div class="analytics-value">${fmt0(avgExpense)}</div>
    </div>
    <div class="analytics-item">
      <h4>Highest Expense</h4>
      <div class="analytics-value">${fmt0(maxExpense)}</div>
    </div>
    <div class="analytics-item">
      <h4>Lowest Expense</h4>
      <div class="analytics-value">${fmt0((minExpense === Infinity ? 0 : minExpense))}</div>
    </div>
    <div class="analytics-item">
      <h4>Monthly Income</h4>
      <div class="analytics-value">${fmt0(income)}</div>
    </div>
  `;
}

function updateBudgetsDisplay(byCategory) {
  const budgetsDisplay = document.getElementById('budgetsList');
  if (!budgetsDisplay) return;

  const budgetHTML = Object.entries(budgets).map(([cat, limit]) => {
    const spent = byCategory[cat] || 0;
    const pct = Math.round((spent / limit) * 100);
    const status = spent > limit ? 'exceeded' : spent > limit * 0.8 ? 'warning' : '';
    
    return `
      <div class="budget-item ${status}">
        <h4>${cat}</h4>
        <div>Spent: ${fmt0(spent)} / R ${limit}</div>
        <div class="budget-bar">
          <div class="budget-fill" style="width: ${Math.min(pct, 100)}%">${pct}%</div>
        </div>
      </div>
    `;
  }).join('');

  budgetsDisplay.innerHTML = budgetHTML || '<p style="color: #6c757d;">No budgets set</p>';

  // Goals display
  const goalsDisplay = document.getElementById('goalsList');
  if (goalsDisplay) {
    const goalsHTML = savingsGoals.map(goal => {
      const saved = goal.currentAmount || 0;
      const pct = Math.round((saved / goal.targetAmount) * 100);
      
      return `
        <div class="goal-item">
          <h4>${goal.name}</h4>
          <div>Saved: ${fmt0(saved)} / R ${goal.targetAmount}</div>
          <div class="goal-bar">
            <div class="goal-fill" style="width: ${Math.min(pct, 100)}%">${pct}%</div>
          </div>
        </div>
      `;
    }).join('');

    goalsDisplay.innerHTML = goalsHTML || '<p style="color: #6c757d;">No savings goals set</p>';
  }
}

// ─── FORM HANDLING ───────────────────────────────────────
form.addEventListener('submit', e => {
  e.preventDefault();

  const amount = Number(document.getElementById('amount').value);
  const isRecurring = document.getElementById('isRecurring').checked;
  
  if (amount <= 0) return;

  const entry = {
    date:     document.getElementById('date').value,
    amount,
    category: document.getElementById('category').value,
    type:     document.getElementById('type').value,
    note:     document.getElementById('note').value.trim()
  };

  transactions.push(entry);
  
  // Add to recurring list if checked
  if (isRecurring) {
    recurringTransactions.push(entry);
  }

  saveData();
  updateUI();

  form.reset();
  document.getElementById('date').value = new Date().toISOString().slice(0,10);
  
  // Show brief success feedback
  const button = form.querySelector('button');
  const originalText = button.textContent;
  button.textContent = '✓ Added';
  setTimeout(() => {
    button.textContent = originalText;
  }, 1000);
});

// Edit Transaction
let editingIndex = -1;

function editTransaction(index) {
  editingIndex = index;
  const t = transactions[index];
  document.getElementById('editDate').value = t.date;
  document.getElementById('editAmount').value = t.amount;
  document.getElementById('editCategory').value = t.category;
  document.getElementById('editType').value = t.type;
  document.getElementById('editNote').value = t.note || '';
  editModal.classList.add('show');
}

document.getElementById('editForm').addEventListener('submit', e => {
  e.preventDefault();
  
  if (editingIndex < 0) return;
  
  transactions[editingIndex] = {
    date: document.getElementById('editDate').value,
    amount: Number(document.getElementById('editAmount').value),
    category: document.getElementById('editCategory').value,
    type: document.getElementById('editType').value,
    note: document.getElementById('editNote').value.trim()
  };
  
  saveData();
  updateUI();
  editModal.classList.remove('show');
});

document.getElementById('deleteTransactionBtn').addEventListener('click', () => {
  if (editingIndex >= 0) {
    transactions.splice(editingIndex, 1);
    saveData();
    updateUI();
    editModal.classList.remove('show');
  }
});

// Budget Management
document.getElementById('setBudgetBtn').addEventListener('click', () => {
  const category = document.getElementById('budgetCategory').value;
  const amount = Number(document.getElementById('budgetAmount').value);
  
  if (category && amount > 0) {
    budgets[category] = amount;
    saveData();
    updateUI();
    document.getElementById('budgetCategory').value = '';
    document.getElementById('budgetAmount').value = '';
  }
});

// Savings Goals
document.getElementById('setGoalBtn').addEventListener('click', () => {
  const name = document.getElementById('goalName').value;
  const amount = Number(document.getElementById('goalAmount').value);
  
  if (name && amount > 0) {
    savingsGoals.push({
      name,
      targetAmount: amount,
      currentAmount: 0,
      created: new Date().toISOString()
    });
    saveData();
    updateUI();
    document.getElementById('goalName').value = '';
    document.getElementById('goalAmount').value = '';
  }
});

// Month Navigation
prevMonthBtn.addEventListener('click', () => {
  currentMonth.setMonth(currentMonth.getMonth() - 1);
  updateUI();
});

nextMonthBtn.addEventListener('click', () => {
  currentMonth.setMonth(currentMonth.getMonth() + 1);
  updateUI();
});

// Filtering
searchInput.addEventListener('input', updateUI);
categoryFilter.addEventListener('change', updateUI);
typeFilter.addEventListener('change', updateUI);

clearFiltersBtn.addEventListener('click', () => {
  searchInput.value = '';
  categoryFilter.value = '';
  typeFilter.value = '';
  updateUI();
});

// Dark Mode
darkModeBtn.addEventListener('click', () => {
  document.body.classList.toggle('dark-mode');
  localStorage.setItem('darkMode', document.body.classList.contains('dark-mode'));
  updateFooterDarkModeLink();
  updateUI();
});

document.getElementById('footerDarkMode').addEventListener('click', e => {
  e.preventDefault();
  darkModeBtn.click();
});

function updateFooterDarkModeLink() {
  const footerLink = document.getElementById('footerDarkMode');
  if (footerLink) {
    const isDarkMode = document.body.classList.contains('dark-mode');
    footerLink.textContent = `Dark Mode: ${isDarkMode ? 'ON' : 'OFF'}`;
  }
}

// Clear all data
function clearAllData() {
  if (confirm('Are you sure you want to delete ALL data? This cannot be undone.')) {
    transactions = [];
    budgets = {};
    savingsGoals = [];
    recurringTransactions = [];
    saveData();
    updateUI();
    alert('All data has been cleared.');
  }
}

// Export CSV
exportCSVBtn.addEventListener('click', () => {
  const monthTransactions = getThisMonthTransactions();
  let csv = 'date,amount,category,type,note\n';
  monthTransactions.forEach(t => {
    csv += `${t.date},${t.amount},"${t.category}",${t.type},"${t.note}"\n`;
  });
  
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `transactions-${getCurrentMonthKey()}.csv`;
  a.click();
});

// Export PDF
exportPDFBtn.addEventListener('click', () => {
  const monthKey = getCurrentMonthKey();
  const { income, expense, savingsRate } = calculateTotals();
  const element = document.createElement('div');
  element.innerHTML = `
    <h2>Finance Report - ${monthKey}</h2>
    <p><strong>Income:</strong> ${fmt(income)}</p>
    <p><strong>Expenses:</strong> ${fmt(expense)}</p>
    <p><strong>Balance:</strong> ${fmt((income - expense))}</p>
    <p><strong>Savings Rate:</strong> ${savingsRate}%</p>
  `;
  
  html2pdf().set({ margin: 10, filename: `report-${monthKey}.pdf` }).save(element);
});

// Modal close
document.querySelectorAll('.modal-close').forEach(btn => {
  btn.addEventListener('click', e => {
    e.target.closest('.modal').classList.remove('show');
  });
});

document.querySelectorAll('.modal').forEach(modal => {
  modal.addEventListener('click', e => {
    if (e.target === modal) {
      modal.classList.remove('show');
    }
  });
});

// ─── INIT ────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('date').value = new Date().toISOString().slice(0,10);
  
  // Load dark mode preference
  if (localStorage.getItem('darkMode') === 'true') {
    document.body.classList.add('dark-mode');
  }
  
  // Update footer dark mode link
  updateFooterDarkModeLink();

  if (!localStorage.getItem('financeSeeded') && !transactions.length && !Object.keys(budgets).length && !savingsGoals.length) {
    seedSampleData();
  }
  
  // Apply recurring transactions for this month if not already applied
  const monthKey = getCurrentMonthKey();
  const monthTransactions = getThisMonthTransactions();
  
  recurringTransactions.forEach(recurring => {
    if (!monthTransactions.some(t => t.date === recurring.date && t.amount === recurring.amount && t.category === recurring.category)) {
      transactions.push({
        ...recurring,
        date: new Date().toISOString().slice(0,10)
      });
    }
  });
  
  saveData();
  updateUI();
  
  // Prevent zoom on input focus for iOS
  document.addEventListener('touchstart', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') {
      e.target.style.fontSize = '16px';
    }
  }, false);
});