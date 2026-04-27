// Mixed creditcard.csv entries (safe + fraud) for realistic random sampling
const CREDIT_DATA = `Time,V1,V2,V3,V4,V5,V6,V7,V8,V9,V10,V11,V12,V13,V14,V15,V16,V17,V18,V19,V20,V21,V22,V23,V24,V25,V26,V27,V28,Amount,Class
0,-1.3598071336738,-0.0727811733098497,2.53634673796914,1.37815522427443,-0.338320769942518,0.462387777762292,0.239598554061257,0.0986979012610507,0.363786969611213,0.0907941719789316,-0.551599533260813,-0.617800855762348,-0.991389847235408,-0.311169353699879,1.46817697209427,-0.470400525259478,0.207971241929242,0.0257905801985591,0.403992960255733,0.251412098239705,-0.018306777944153,0.277837575558899,-0.110473910188767,0.0669280749146731,0.128539358273528,-0.189114843888824,0.133558376740387,-0.0210530534538215,149.62,0
1,1.19185711131486,0.26615071205963,0.16648011335321,0.448154078460911,0.0600176492822243,-0.0823608088155687,-0.0788029833323113,0.0851016549148104,-0.255425128109186,-0.166974414004614,1.61272666105479,1.06523531137287,0.48909501589608,-0.143772296441519,0.635558093258208,0.463917041022171,-0.114804663102346,-0.183361270123994,-0.145783041325259,-0.0690831352230203,-0.225775248033138,-0.638671952771851,0.101288021253234,-0.339846475529127,0.167170404418143,0.125894532368176,-0.00898309914322813,0.0147241691924927,2.69,0
406.0,-2.3122265423263,1.95199201064158,-1.60985073229769,3.9979055875468,-0.522187864667764,-1.42654531920595,-2.53738730624579,1.39165724829804,-2.77008927719433,-2.77227214465915,3.20203320709635,-2.89990738849473,-0.595221881324605,-4.28925378244217,0.389724120274487,-1.14074717980657,-2.83005567450437,-0.0168224681808257,0.416955705037907,0.126910559061474,0.517232370861764,-0.0350493686052974,-0.465211076182388,0.320198198514526,0.0445191674731724,0.177839798284401,0.261145002567677,-0.143275874698919,0.0,1
472.0,-3.0435406239976,-3.15730712090228,1.08846277997285,2.2886436183814,1.35980512966107,-1.06482252298131,0.325574266158614,-0.0677936531906277,-0.270952836226548,-0.838586564582682,-0.414575448285725,-0.503140859566824,0.676501544635863,-1.69202893305906,2.00063483909015,0.666779695901966,0.599717413841732,1.72532100745514,0.283344830149495,2.10233879259444,0.661695924845707,0.435477208966341,1.37596574254306,-0.293803152734021,0.279798031841214,-0.145361714815161,-0.252773122530705,0.0357642251788156,529.0,1
4462.0,-2.30334956758553,1.759247460267,-0.359744743330052,2.33024305053917,-0.821628328375422,-0.0757875706194599,0.562319782266954,-0.399146578487216,-0.238253367661746,-1.52541162656194,2.03291215755072,-6.56012429505962,0.0229373234890961,-1.47010153611197,-0.698826068579047,-2.28219382856251,-4.78183085597533,-2.61566494476124,-1.33444106667307,-0.430021867171611,-0.294166317554753,-0.932391057274991,0.172726295799422,-0.0873295379700724,-0.156114264651172,-0.542627889040196,0.0395659889264757,-0.153028796529788,239.93,1`;

let parsedData = [];
let currentTransaction = null;
let latestBatchResults = null;

// Page detection
const currentPage = window.location.pathname;

document.addEventListener('DOMContentLoaded', function() {
    parseCSVData();

    // Page-specific initialization
    if (currentPage === '/' || currentPage === '/dashboard') {
        loadDashboardStats();
    }
    else if (currentPage === '/random') {
        // Random page specific init
    }
    else if (currentPage === '/upload') {
        const csvFile = document.getElementById('csvFile');
        if (csvFile) csvFile.addEventListener('change', handleFileSelect);
    }
    else if (currentPage === '/history') {
        loadHistoryPage();
    }
    else if (currentPage === '/results') {
        // Results page uses inline script
    }

    // Load history widget if present (for pages that have it)
    const historyList = document.getElementById('history-list');
    if (historyList) {
        loadHistory();
    }
});

function parseCSVData() {
    const lines = CREDIT_DATA.trim().split('\n');
    parsedData = lines.slice(1).map(line => {
        const values = line.split(',');
        return values.map(v => isNaN(parseFloat(v)) ? parseInt(v) : parseFloat(v));
    }).filter(row => row.length === 31);
    console.log(`Loaded ${parsedData.length} transactions (${parsedData.filter(row => row[30] === 1).length} fraud)`);
}

// ==================== DASHBOARD ====================

function loadDashboardStats() {
    const statsGrid = document.getElementById('statsGrid');
    if (!statsGrid) return;

    const history = JSON.parse(localStorage.getItem('fraudHistory') || '[]');
    const totalPredictions = history.length;
    const fraudCount = history.filter(h => h.isFraud).length;
    const safeCount = totalPredictions - fraudCount;
    const avgRisk = totalPredictions > 0
        ? (history.reduce((sum, h) => sum + parseFloat(h.probability), 0) / totalPredictions).toFixed(1)
        : 0;

    statsGrid.innerHTML = `
        <div class="stat-card">
            <div class="stat-value">${totalPredictions}</div>
            <div class="stat-label">Total Analyses</div>
        </div>
        <div class="stat-card fraud">
            <div class="stat-value">${fraudCount}</div>
            <div class="stat-label">Fraud Detected</div>
        </div>
        <div class="stat-card safe">
            <div class="stat-value">${safeCount}</div>
            <div class="stat-label">Safe Transactions</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${avgRisk}%</div>
            <div class="stat-label">Avg Risk Level</div>
        </div>
    `;
}

// ==================== RANDOM TRANSACTION ====================

async function loadRandomTransaction() {
    if (parsedData.length === 0) {
        showResult('No data available. Refresh page.', 'danger');
        return;
    }

    const randomIndex = Math.floor(Math.random() * parsedData.length);
    currentTransaction = parsedData[randomIndex];

    const btn = document.getElementById('randomBtn');
    const spinner = document.getElementById('randomSpinner');

    btn.disabled = true;
    spinner.style.display = 'block';
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';

    setTimeout(() => {
        btn.disabled = false;
        spinner.style.display = 'none';
        btn.innerHTML = `
            <span class="btn-content">
                <i class="fas fa-random"></i>
                Load New Random Transaction
            </span>
            <div class="spinner" id="randomSpinner"></div>
        `;

        displayTransaction(currentTransaction);
        document.getElementById('predictBtn').style.display = 'block';
        document.getElementById('transaction-display').style.display = 'block';
    }, 800);
}

function displayTransaction(features) {
    const displayDiv = document.getElementById('transaction-values');
    if (!displayDiv) return;
    displayDiv.innerHTML = '';

    const keyFeatures = [
        {name: 'Time', index: 0},
        {name: 'V1', index: 1},
        {name: 'Amount', index: 29},
        {name: 'V3', index: 3},
        {name: 'V7', index: 7},
        {name: 'V10', index: 10},
        {name: 'V12', index: 12},
        {name: 'V14', index: 14},
        {name: 'V17', index: 17}
    ];

    keyFeatures.forEach(({name, index}) => {
        const div = document.createElement('div');
        div.className = 'transaction-item';
        div.innerHTML = `
            <span class="feature-name">${name}</span>
            <span class="feature-value">${features[index].toFixed(2)}</span>
        `;
        displayDiv.appendChild(div);
    });
}

async function predict() {
    if (!currentTransaction) {
        showResult('Please load a random transaction first', 'warning');
        return;
    }

    const btn = document.getElementById('predictBtn');
    const spinner = document.getElementById('spinner');
    const resultDiv = document.getElementById('result');

    btn.disabled = true;
    spinner.style.display = 'block';
    btn.innerHTML = 'Analyzing...';

    try {
        const response = await fetch('/predict', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({features: currentTransaction.slice(0, 30)})
        });

        const data = await response.json();

        if (data.error) {
            showResult(`Error: ${data.error}`, 'danger');
        } else {
            const isFraud = data.fraud === 1;
            const prob = data.probability;
            showResult(isFraud, prob);
            addToHistory(currentTransaction.slice(0, 30), isFraud, prob);
        }
    } catch (err) {
        showResult('Server error. Check if app.py is running.', 'danger');
    } finally {
        btn.disabled = false;
        spinner.style.display = 'none';
        btn.innerHTML = `
            <span class="btn-content">
                <i class="fas fa-search"></i>
                Analyze Transaction
            </span>
            <div class="spinner" id="spinner"></div>
        `;
    }
}

function showResult(isFraud, probability = 0) {
    const resultDiv = document.getElementById('result');
    if (!resultDiv) return;

    const probPercent = parseFloat(probability).toFixed(1);
    const clampedWidth = Math.min(100, Math.max(0, probPercent));

    if (typeof isFraud === 'boolean' || isFraud === 1 || isFraud === 0) {
        const fraudBool = isFraud === 1 || isFraud === true;
        if (fraudBool) {
            resultDiv.innerHTML = `
                <i class="fas fa-exclamation-triangle"></i>
                <div>Fraud Detected!</div>
                <div>Risk: ${probPercent}%</div>
                <div class="progress-bar">
                    <div class="progress-fill danger-fill" style="width: ${clampedWidth}%"></div>
                </div>
            `;
            resultDiv.className = 'result danger';
        } else {
            resultDiv.innerHTML = `
                <i class="fas fa-check-circle"></i>
                <div>Safe Transaction</div>
                <div>Confidence: ${(100-probPercent).toFixed(1)}%</div>
                <div class="progress-bar">
                    <div class="progress-fill success-fill" style="width: ${100-clampedWidth}%"></div>
                </div>
            `;
            resultDiv.className = 'result success';
        }
    } else {
        const message = isFraud;
        const type = probability || 'info';
        const icon = type === 'danger' ? 'exclamation-circle' : type === 'warning' ? 'exclamation-triangle' : 'info-circle';
        resultDiv.innerHTML = `<i class="fas fa-${icon}"></i> <div>${message}</div>`;
        resultDiv.className = `result ${type}`;
    }
}

// ==================== HISTORY ====================

function addToHistory(features, isFraud, probability) {
    const history = JSON.parse(localStorage.getItem('fraudHistory') || '[]');
    const timestamp = new Date().toLocaleTimeString();
    const amount = features[29].toFixed(2);

    history.unshift({
        timestamp,
        amount,
        probability: parseFloat(probability).toFixed(1),
        isFraud
    });

    // Keep up to 50 entries in full history
    history.splice(50);
    localStorage.setItem('fraudHistory', JSON.stringify(history));

    // Update history widget if present
    const historyList = document.getElementById('history-list');
    if (historyList) {
        renderHistory(history);
    }
}

function renderHistory(history) {
    const list = document.getElementById('history-list');
    if (!list) return;
    list.innerHTML = '';

    // Show only last 5 in widget
    const displayHistory = history.slice(0, 5);

    displayHistory.forEach((item, index) => {
        const div = document.createElement('div');
        div.className = `history-item ${item.isFraud ? 'danger' : 'success'}`;
        div.style.animationDelay = `${index * 0.1}s`;
        div.innerHTML = `
            <span>${item.timestamp} | $${item.amount}</span>
            <span>${item.isFraud ? '🚨 Fraud' : '✅ Safe'} ${item.probability}%</span>
        `;
        list.appendChild(div);
    });
}

function loadHistory() {
    const history = JSON.parse(localStorage.getItem('fraudHistory') || '[]');
    renderHistory(history);
}

function loadHistoryPage() {
    const history = JSON.parse(localStorage.getItem('fraudHistory') || '[]');
    const list = document.getElementById('history-list');
    const emptyState = document.getElementById('empty-history');
    const statsDiv = document.getElementById('historyStats');

    if (!list) return;

    if (history.length === 0) {
        list.style.display = 'none';
        if (emptyState) emptyState.style.display = 'flex';
        if (statsDiv) statsDiv.innerHTML = '';
        return;
    }

    list.style.display = 'block';
    if (emptyState) emptyState.style.display = 'none';

    // Update stats
    const fraudCount = history.filter(h => h.isFraud).length;
    const safeCount = history.length - fraudCount;
    if (statsDiv) {
        statsDiv.innerHTML = `
            <span class="stat-badge total"><i class="fas fa-list"></i> ${history.length} Total</span>
            <span class="stat-badge fraud"><i class="fas fa-exclamation-triangle"></i> ${fraudCount} Fraud</span>
            <span class="stat-badge safe"><i class="fas fa-check-circle"></i> ${safeCount} Safe</span>
        `;
    }

    list.innerHTML = '';
    history.forEach((item, index) => {
        const div = document.createElement('div');
        div.className = `history-item ${item.isFraud ? 'danger' : 'success'}`;
        div.style.animationDelay = `${index * 0.05}s`;
        div.innerHTML = `
            <div class="history-item-info">
                <span class="history-time"><i class="fas fa-clock"></i> ${item.timestamp}</span>
                <span class="history-amount"><i class="fas fa-dollar-sign"></i> ${item.amount}</span>
            </div>
            <div class="history-item-result">
                <span class="history-badge ${item.isFraud ? 'fraud-badge' : 'safe-badge'}">
                    ${item.isFraud ? '🚨 Fraud' : '✅ Safe'}
                </span>
                <span class="history-prob">${item.probability}% risk</span>
            </div>
        `;
        list.appendChild(div);
    });
}

function clearHistory() {
    if (confirm('Are you sure you want to clear all history?')) {
        localStorage.removeItem('fraudHistory');
        loadHistoryPage();
    }
}

// ==================== UPLOAD CSV ====================

function handleFileSelect(e) {
    const file = e.target.files[0];
    if (!file) return;
    document.getElementById('fileLabel').textContent = file.name;
    document.getElementById('selectFileBtn').style.display = 'none';
    document.getElementById('uploadBtn').style.display = 'flex';
}

async function uploadCSV() {
    const fileInput = document.getElementById('csvFile');
    const file = fileInput.files[0];
    if (!file) {
        showResult('Please select a CSV file first', 'warning');
        return;
    }

    const btn = document.getElementById('uploadBtn');
    const spinner = document.getElementById('uploadSpinner');

    btn.disabled = true;
    spinner.style.display = 'block';
    btn.innerHTML = 'Classifying...';

    const formData = new FormData();
    formData.append('file', file);

    try {
        const response = await fetch('/predict_csv', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (data.error) {
            showResult(`Error: ${data.error}`, 'danger');
            const batchDiv = document.getElementById('batch-results');
            if (batchDiv) batchDiv.style.display = 'none';
        } else {
            latestBatchResults = data;
            displayBatchResults(data);
            const resultDiv = document.getElementById('result');
            if (resultDiv) {
                resultDiv.style.display = 'flex';
                showResult(`Batch complete! ${data.fraud_count} fraud / ${data.safe_count} safe`, 'success');
            }
        }
    } catch (err) {
        showResult('Server error during upload. Check if app.py is running.', 'danger');
    } finally {
        btn.disabled = false;
        spinner.style.display = 'none';
        btn.innerHTML = `
            <span class="btn-content">
                <i class="fas fa-cloud-upload-alt"></i>
                Classify Dataset
            </span>
            <div class="spinner" id="uploadSpinner"></div>
        `;
    }
}

function displayBatchResults(data) {
    const batchDiv = document.getElementById('batch-results');
    if (!batchDiv) return;
    batchDiv.style.display = 'block';

    const summaryDiv = document.getElementById('summaryCards');
    summaryDiv.innerHTML = `
        <div class="summary-card total">
            <div class="summary-value">${data.total}</div>
            <div class="summary-label">Total</div>
        </div>
        <div class="summary-card fraud">
            <div class="summary-value">${data.fraud_count}</div>
            <div class="summary-label">Fraud</div>
        </div>
        <div class="summary-card safe">
            <div class="summary-value">${data.safe_count}</div>
            <div class="summary-label">Safe</div>
        </div>
        ${data.accuracy !== undefined ? `
        <div class="summary-card accuracy">
            <div class="summary-value">${data.accuracy}%</div>
            <div class="summary-label">Accuracy</div>
        </div>` : ''}
    `;

    const tbody = document.getElementById('resultsTableBody');
    tbody.innerHTML = '';

    data.results.forEach((row, index) => {
        const tr = document.createElement('tr');
        tr.className = row.fraud ? 'fraud-row' : 'safe-row';
        const probWidth = Math.min(100, Math.max(0, row.probability));
        tr.innerHTML = `
            <td>${row.index + 1}</td>
            <td>${row.time.toFixed(2)}</td>
            <td>$${row.amount.toFixed(2)}</td>
            <td>${row.fraud ? '<span class="badge fraud-badge">Fraud</span>' : '<span class="badge safe-badge">Safe</span>'}</td>
            <td>
                <div class="table-progress">
                    <div class="table-progress-fill ${row.fraud ? 'danger-fill' : 'success-fill'}" style="width: ${probWidth}%"></div>
                    <span>${row.probability.toFixed(1)}%</span>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });

    batchDiv.scrollIntoView({ behavior: 'smooth' });
}

function downloadResultsCSV() {
    if (!latestBatchResults) return;

    let csv = 'Index,Time,Amount,Prediction,Probability,IsFraud\n';
    latestBatchResults.results.forEach(r => {
        csv += `${r.index + 1},${r.time},${r.amount},${r.fraud ? 'Fraud' : 'Safe'},${r.probability.toFixed(4)},${r.fraud}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fraud_detection_results.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
}

