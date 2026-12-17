const STORAGE_KEY = 'product_label_generator_data_v1';

// ডিফল্ট ডেটা
const defaultData = {
  companyName: 'রাফিন ফুড',
  productName: 'মিনি হানি নাটস',
  mfgDate: '2026-11-01',
  expDate: '2027-11-01',
  productPrice: '30.00',
  paperSize: 'A4',
  columnsCount: '6',
  stickerScale: '100',
  stickerCount: '66',
  showCutBorder: true
};

// DOM এলিমেন্ট রেফারেন্স
const form = document.getElementById('labelForm');
const companyInput = document.getElementById('companyName');
const productInput = document.getElementById('productName');
const mfgInput = document.getElementById('mfgDate');
const expInput = document.getElementById('expDate');
const priceInput = document.getElementById('productPrice');
const paperSelect = document.getElementById('paperSize');
const columnsSelect = document.getElementById('columnsCount');
const scaleInput = document.getElementById('stickerScale');
const scaleValueLabel = document.getElementById('scaleValue');
const countInput = document.getElementById('stickerCount');
const borderCheckbox = document.getElementById('showCutBorder');

const printSheet = document.getElementById('printSheet');
const sheetScrollArea = document.querySelector('.sheet-scroll-area');
const sheetInfo = document.getElementById('sheetInfo');
const printBtn = document.getElementById('printBtn');
const resetBtn = document.getElementById('resetBtn');

function isPosPaper(size) {
  return size === 'POS-2in' || size === 'POS-3in';
}

function getPaperLabel(size) {
  switch (size) {
    case 'POS-2in':
      return 'POS 2" (58mm)';
    case 'POS-3in':
      return 'POS 3" (80mm)';
    default:
      return size;
  }
}

// YYYY-MM-DD কে DD-MM-YYYY ফরম্যাটে রূপান্তর
function formatDateDMY(isoDate) {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

// বারকোড পেলোড সংক্ষিপ্ত ও নির্ভুল রাখা যাতে বারকোড অতিরিক্ত চওড়া না হয়
function buildBarcodePayload(data) {
  const cleanPrice = String(data.productPrice || '').replace(/[^0-9.]/g, '') || '0';
  const mfgCompact = (data.mfgDate || '').replace(/-/g, '');
  const expCompact = (data.expDate || '').replace(/-/g, '');
  const asciiTag = `${data.companyName}|${data.productName}`.replace(/[^\x20-\x7E]/g, '');

  if (asciiTag.length >= 2) {
    return `${asciiTag.slice(0, 14)}|${mfgCompact}|${expCompact}|${cleanPrice}`;
  }
  return `P${cleanPrice}-${mfgCompact}-${expCompact}`;
}

// LocalStorage থেকে ডেটা লোড
function loadSavedData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return { ...defaultData, ...JSON.parse(saved) };
    }
  } catch (err) {
    console.error('LocalStorage লোড ত্রুটি:', err);
  }
  return { ...defaultData };
}

// LocalStorage-এ ডেটা সেভ
function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('LocalStorage সেভ ত্রুটি:', err);
  }
}

// ফর্মে ডেটা বসানো
function populateForm(data) {
  companyInput.value = data.companyName;
  productInput.value = data.productName;
  mfgInput.value = data.mfgDate;
  expInput.value = data.expDate;
  priceInput.value = data.productPrice;
  paperSelect.value = data.paperSize;
  columnsSelect.value = data.columnsCount;
  scaleInput.value = data.stickerScale;
  scaleValueLabel.textContent = `${data.stickerScale}%`;
  countInput.value = data.stickerCount;
  borderCheckbox.checked = Boolean(data.showCutBorder);
}

// ফর্ম থেকে বর্তমান ডেটা সংগ্রহ
function getFormData() {
  return {
    companyName: companyInput.value.trim(),
    productName: productInput.value.trim(),
    mfgDate: mfgInput.value,
    expDate: expInput.value,
    productPrice: priceInput.value.trim(),
    paperSize: paperSelect.value,
    columnsCount: columnsSelect.value,
    stickerScale: scaleInput.value,
    stickerCount: Math.max(1, Math.min(150, parseInt(countInput.value, 10) || 66)),
    showCutBorder: borderCheckbox.checked
  };
}

// মোবাইল ও ট্যাবলেটের ছোট স্ক্রিনে প্রিন্ট শিট প্রিভিউ অটো-ফিট করা
function fitSheetPreview() {
  if (!printSheet || !sheetScrollArea) return;

  printSheet.style.transform = 'none';
  sheetScrollArea.style.height = 'auto';

  const availableWidth = sheetScrollArea.clientWidth;
  const sheetWidth = printSheet.offsetWidth;
  const sheetHeight = printSheet.offsetHeight;

  if (availableWidth > 0 && sheetWidth > availableWidth) {
    const scale = availableWidth / sheetWidth;
    printSheet.style.transform = `scale(${scale})`;
    sheetScrollArea.style.height = `${Math.ceil(sheetHeight * scale) + 12}px`;
  } else {
    printSheet.style.transform = 'none';
    sheetScrollArea.style.height = 'auto';
  }
}

// স্টিকার শিট রেন্ডার ও বারকোড জেনারেট
function renderLabels(data) {
  const posMode = isPosPaper(data.paperSize);
  printSheet.className = `print-sheet paper-${data.paperSize}${posMode ? ' pos-mode' : ''}`;

  document.documentElement.style.setProperty('--cols', data.columnsCount);
  document.documentElement.style.setProperty('--sticker-scale', Number(data.stickerScale) / 100);

  sheetInfo.textContent = `পেপার: ${getPaperLabel(data.paperSize)} | প্রতি সারিতে ${data.columnsCount}টি স্টিকার | মোট ${data.stickerCount}টি`;

  const mfgFormatted = formatDateDMY(data.mfgDate);
  const expFormatted = formatDateDMY(data.expDate);
  const barcodePayload = buildBarcodePayload(data);

  printSheet.innerHTML = '';

  const fragment = document.createDocumentFragment();

  for (let i = 0; i < data.stickerCount; i++) {
    const card = document.createElement('div');
    card.className = `sticker-card ${data.showCutBorder ? 'with-border' : ''}`;

    card.innerHTML = `
      <div class="st-company">${escapeHtml(data.companyName)}</div>
      <div class="st-product">${escapeHtml(data.productName)}</div>
      <div class="st-dates">
        <div>MFG: ${escapeHtml(mfgFormatted)}</div>
        <div>EXP: ${escapeHtml(expFormatted)}</div>
      </div>
      <div class="st-barcode-wrap">
        <svg class="barcode-svg"></svg>
      </div>
      <div class="st-price">Price: <strong>${escapeHtml(data.productPrice)}</strong></div>
    `;

    fragment.appendChild(card);
  }

  printSheet.appendChild(fragment);

  const svgs = printSheet.querySelectorAll('.barcode-svg');
  svgs.forEach((svg) => {
    try {
      JsBarcode(svg, barcodePayload, {
        format: 'CODE128',
        lineColor: '#1a1515',
        width: posMode ? 0.9 : 0.95,
        height: posMode ? 56 : 58,
        displayValue: false,
        margin: 0
      });
    } catch (e) {
      JsBarcode(svg, `${data.productPrice}-${mfgFormatted}`, {
        format: 'CODE128',
        lineColor: '#1a1515',
        width: 1,
        height: 54,
        displayValue: false,
        margin: 0
      });
    }
  });

  requestAnimationFrame(fitSheetPreview);
}

// XSS প্রতিরোধে নিরাপদ HTML এস্কেপিং
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ইভেন্ট লিসেনারসমূহ
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const currentData = getFormData();
  saveData(currentData);
  renderLabels(currentData);

  if (window.innerWidth <= 1024) {
    document.querySelector('.preview-wrapper').scrollIntoView({ behavior: 'smooth' });
  }
});

// পেপার সাইজ পরিবর্তন করলে POS-এর জন্য ১ কলাম ও শিট থেকে ফিরলে ৬ কলাম সেট করা
paperSelect.addEventListener('change', () => {
  if (isPosPaper(paperSelect.value)) {
    columnsSelect.value = '1';
  } else if (columnsSelect.value === '1') {
    columnsSelect.value = '6';
  }
  const currentData = getFormData();
  saveData(currentData);
  renderLabels(currentData);
});

[columnsSelect, countInput, borderCheckbox].forEach((el) => {
  el.addEventListener('change', () => {
    const currentData = getFormData();
    saveData(currentData);
    renderLabels(currentData);
  });
});

scaleInput.addEventListener('input', () => {
  scaleValueLabel.textContent = `${scaleInput.value}%`;
  const currentData = getFormData();
  saveData(currentData);
  renderLabels(currentData);
});

printBtn.addEventListener('click', () => {
  const currentData = getFormData();
  saveData(currentData);
  renderLabels(currentData);
  window.print();
});

resetBtn.addEventListener('click', () => {
  localStorage.removeItem(STORAGE_KEY);
  populateForm(defaultData);
  renderLabels(defaultData);
});

window.addEventListener('resize', fitSheetPreview);

document.addEventListener('DOMContentLoaded', () => {
  const initialData = loadSavedData();
  populateForm(initialData);
  renderLabels(initialData);
});