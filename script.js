// =============================================
// PANDA CRED – Simulador de Empréstimo
// Contato: (75) 9 9828-9598 | Amargosa/BA
// =============================================

// ── Tabelas de taxas (lógica original mantida) ──
const taxasAbaixo5k = {
    1: 10.50, 2: 11.16, 3: 11.63, 4: 12.19, 5: 12.75, 6: 13.22,
    7: 13.97, 8: 14.44, 9: 14.72, 10: 15.25, 11: 16.03, 12: 16.58,
    13: 19.40, 14: 19.87, 15: 20.34, 16: 20.81, 17: 21.28, 18: 21.75
};

const taxasAcima5k = {
    1: 10.25, 2: 10.91, 3: 11.38, 4: 11.94, 5: 12.50, 6: 12.97,
    7: 13.73, 8: 14.20, 9: 14.48, 10: 14.53, 11: 15.87, 12: 16.25,
    13: 17.07, 14: 17.56, 15: 18.04, 16: 18.52, 17: 19.00, 18: 19.49
};

// ── DOM ──
const loanAmountInput  = document.getElementById('loanAmount');
const installmentsSelect = document.getElementById('installments');
const generatePrintBtn = document.getElementById('generatePrint');
const tableBody        = document.getElementById('tableBody');
const printModal       = document.getElementById('printModal');
const printContent     = document.getElementById('printContent');
const downloadPrintBtn = document.getElementById('downloadPrint');
const closePrintBtns   = [document.getElementById('closePrint'), document.getElementById('closePrint2')];
const rangeBadge       = document.getElementById('rangeBadge');
const rangeText        = document.getElementById('rangeText');
const tableRangeBadge  = document.getElementById('tableRangeBadge');

let currentSimulation = null;

// ── Init ──
document.addEventListener('DOMContentLoaded', () => {
    updateTable();
    setupEventListeners();
    animateEntrance();
});

// ── Events ──
function setupEventListeners() {
    loanAmountInput.addEventListener('input', () => {
        sanitizeInput();
        updateTable();
        updateRangeBadge();
    });

    installmentsSelect.addEventListener('change', updateTable);

    generatePrintBtn.addEventListener('click', generatePrint);
    downloadPrintBtn.addEventListener('click', downloadPrint);

    closePrintBtns.forEach(btn => {
        if (btn) btn.addEventListener('click', closePrintModal);
    });

    // Fechar ao clicar no backdrop
    printModal.addEventListener('click', (e) => {
        if (e.target === printModal || e.target.classList.contains('modal-backdrop')) {
            closePrintModal();
        }
    });
}

// ── Input sanitizer ──
function sanitizeInput() {
    let v = loanAmountInput.value.replace(/[^\d.,]/g, '').replace(',', '.');
    loanAmountInput.value = v;
}

// ── Badge de faixa ──
function updateRangeBadge() {
    const val = parseFloat(loanAmountInput.value) || 0;
    if (val > 0) {
        const isAbove = val >= 5000;
        rangeText.textContent = isAbove
            ? `Tabela Acima de R$ 5.000 aplicada`
            : `Tabela Abaixo de R$ 5.000 aplicada`;
        rangeBadge.classList.remove('hidden');
    } else {
        rangeBadge.classList.add('hidden');
    }
}

// ── Cálculos ──
function calculateValues(loanAmount, parcelas, taxa) {
    const valorReceber  = loanAmount - (loanAmount * taxa / 100);
    const parcelaReceber = loanAmount / parcelas;
    const valorCobrar   = loanAmount / (1 - taxa / 100);
    const parcelaCobrar = valorCobrar / parcelas;
    return { valorReceber, parcelaReceber, valorCobrar, parcelaCobrar };
}

function formatCurrency(v) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
}

function formatPct(v) { return v.toFixed(2) + '%'; }

// ── Atualizar tabela ──
function updateTable() {
    const loanAmount = parseFloat(loanAmountInput.value) || 0;
    const selected   = installmentsSelect.value;
    const isAbove5k  = loanAmount >= 5000;
    const taxas      = isAbove5k ? taxasAcima5k : taxasAbaixo5k;

    // Badge da tabela
    if (loanAmount > 0) {
        tableRangeBadge.textContent = isAbove5k ? '▲ Acima de R$ 5.000' : '▼ Até R$ 5.000';
    } else {
        tableRangeBadge.textContent = '';
    }

    tableBody.innerHTML = '';

    for (let p = 1; p <= 18; p++) {
        const taxa = taxas[p];
        const tr   = document.createElement('tr');

        if (selected && parseInt(selected) === p) {
            tr.classList.add('selected-row');
        }

        if (loanAmount > 0) {
            const v = calculateValues(loanAmount, p, taxa);
            tr.innerHTML = `
                <td><strong>${p}x</strong></td>
                <td class="highlight-rate">${formatPct(taxa)}</td>
                <td class="highlight-value">${formatCurrency(v.valorReceber)}</td>
                <td>${formatCurrency(v.parcelaReceber)}</td>
                <td class="highlight-value">${formatCurrency(v.valorCobrar)}</td>
                <td>${formatCurrency(v.parcelaCobrar)}</td>
            `;
        } else {
            tr.innerHTML = `
                <td><strong>${p}x</strong></td>
                <td class="highlight-rate">${formatPct(taxa)}</td>
                <td>—</td><td>—</td><td>—</td><td>—</td>
            `;
        }

        tableBody.appendChild(tr);
    }
}

// ── Gerar Print ──
function generatePrint() {
    const loanAmount  = parseFloat(loanAmountInput.value);
    const installments = installmentsSelect.value;

    if (!loanAmount || !installments) {
        shakeBtn(generatePrintBtn);
        return;
    }

    const isAbove5k = loanAmount >= 5000;
    const taxas     = isAbove5k ? taxasAcima5k : taxasAbaixo5k;
    const taxa      = taxas[parseInt(installments)];
    const valores   = calculateValues(loanAmount, parseInt(installments), taxa);

    currentSimulation = { loanAmount, installments: parseInt(installments), taxa, valores, isAbove5k };

    buildPrintContent();
    printModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

// ── Conteúdo do Print (com dados da Panda Cred) ──
function buildPrintContent() {
    const s = currentSimulation;
    const now = new Date().toLocaleString('pt-BR');

    printContent.innerHTML = `
        <div class="print-header">
            <img src="logo.jpg" alt="Panda Cred" class="print-logo-img">
            <div class="print-brand">PANDA<span>CRED</span></div>
            <div class="print-tagline">CRÉDITO RÁPIDO · SEM BUROCRACIA</div>
        </div>

        <div class="print-title-bar">
            📋 SIMULAÇÃO DE EMPRÉSTIMO
        </div>

        <div class="print-block">
            <h3>💳 Se você PASSA ${formatCurrency(s.loanAmount)}</h3>
            <div class="print-row">
                <span class="print-lbl">Você recebe:</span>
                <span class="print-val big">${formatCurrency(s.valores.valorReceber)}</span>
            </div>
            <div class="print-row">
                <span class="print-lbl">Taxa aplicada:</span>
                <span class="print-val">${formatPct(s.taxa)}</span>
            </div>
            <div class="print-row">
                <span class="print-lbl">Parcela a pagar:</span>
                <span class="print-val big">${s.installments}x de ${formatCurrency(s.valores.parcelaReceber)}</span>
            </div>
        </div>

        <div class="print-block">
            <h3>💰 Se você quer RECEBER ${formatCurrency(s.loanAmount)}</h3>
            <div class="print-row">
                <span class="print-lbl">Você passa:</span>
                <span class="print-val big">${formatCurrency(s.valores.valorCobrar)}</span>
            </div>
            <div class="print-row">
                <span class="print-lbl">Taxa aplicada:</span>
                <span class="print-val">${formatPct(s.taxa)}</span>
            </div>
            <div class="print-row">
                <span class="print-lbl">Parcela a pagar:</span>
                <span class="print-val big">${s.installments}x de ${formatCurrency(s.valores.parcelaCobrar)}</span>
            </div>
        </div>

        <div class="print-footer">
            <p><i class="fab fa-whatsapp"></i> <strong>(75) 9 9828-9598</strong></p>
            <p><i class="fas fa-map-marker-alt"></i> Rua Dr. Agenor Araújo, 36 – Centro</p>
            <p><i class="fas fa-store"></i> Em frente ao supermercado Frigolac</p>
            <p><i class="fas fa-city"></i> Amargosa / BA</p>
            <p class="footer-brand">🐼 PANDACRED · Simulação gerada em ${now}</p>
        </div>
    `;
}

// ── Download do Print ──
function downloadPrint() {
    const el = printContent;

    html2canvas(el, {
        backgroundColor: '#ffffff',
        scale: 2.5,
        useCORS: true,
        allowTaint: true,
        width: el.scrollWidth,
        height: el.scrollHeight
    }).then(canvas => {
        const link = document.createElement('a');
        link.download = `pandacred-simulacao-${Date.now()}.jpg`;
        link.href = canvas.toDataURL('image/jpeg', 0.92);
        link.click();
    }).catch(err => {
        console.error('Erro ao gerar imagem:', err);
    });
}

// ── Fechar Modal ──
function closePrintModal() {
    printModal.classList.remove('active');
    document.body.style.overflow = '';
}

// ── Animação de entrada ──
function animateEntrance() {
    const els = document.querySelectorAll('.simulator-card, .table-card');
    els.forEach((el, i) => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(24px)';
        setTimeout(() => {
            el.style.transition = 'opacity 0.55s ease, transform 0.55s cubic-bezier(0.23,1,0.32,1)';
            el.style.opacity = '1';
            el.style.transform = 'translateY(0)';
        }, 100 + i * 150);
    });
}

// ── Shake button (feedback de erro) ──
function shakeBtn(btn) {
    btn.style.animation = 'none';
    btn.offsetHeight; // reflow
    btn.style.animation = 'shake 0.4s ease';
    btn.addEventListener('animationend', () => { btn.style.animation = ''; }, { once: true });
}

// Adicionar keyframe de shake dinamicamente
const shakeStyle = document.createElement('style');
shakeStyle.textContent = `
@keyframes shake {
    0%,100%{transform:translateX(0)}
    20%{transform:translateX(-6px)}
    40%{transform:translateX(6px)}
    60%{transform:translateX(-4px)}
    80%{transform:translateX(4px)}
}`;
document.head.appendChild(shakeStyle);
