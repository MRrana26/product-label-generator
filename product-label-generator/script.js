const STORAGE_KEY = 'product_label_generator_data_v1';

// ডিফল্ট ডেটা (আপনার দেওয়া স্যাম্পল স্টিকার অনুযায়ী)
const defaultData = {
  companyName: 'আদ-দ্বীন ফুড',
  productName: 'তিলের নাড়ু-২০',
  mfgDate: '2026-11-01',
  expDate: '2027-11-01',
  productPrice: '130.00',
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
const sheetInfo = document.getElementById('sheetInfo');
const printBtn = document.getElementById('printBtn');
const resetBtn = document.getElementById('resetBtn');

// YYYY-MM-DD কে DD-MM-YYYY ফরম্যাটে রূপান্তর
function formatDateDMY(isoDate) {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

// বাংলা ও ইংরেজি তথ্যকে Code128 বারকোড উপযোগী স্ট্রিংয়ে রূপান্তর
// যাতে প্রতিষ্ঠানের নাম, প্রোডাক্টের নাম, তারিখ ও মূল্য সব এনকোড থাকে এবং স্ক্যানারে রিড করা যায়
function buildBarcodePayload(data) {
  const rawPayload = `${data.companyName}|${data.productName}|MFG:${formatDateDMY(data.mfgDate)}|EXP:${formatDateDMY(data.expDate)}|TK:${data.productPrice}`;
  // Code128 কেবল ASCII ক্যারেক্টার সাপোর্ট করে; বাংলা থাকলে UTF-8 নিরাপদ ASCII এনকোডিং করা হচ্ছে
  const hasNonAscii = /[^\x20-\x7E]/.test(rawPayload);
  if (!hasNonAscii) {
    return rawPayload;
  }
  // সংক্ষিপ্ত ও নির্ভুল হেক্স/URL-safe এনকোডিং যাতে বারকোড বেশি চওড়া না হয়
  const utf8Bytes = new TextEncoder().encode(rawPayload);
  let binary = '';
  utf8Bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary);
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

// স্টিকার শিট রেন্ডার ও বারকোড জেনারেট
function renderLabels(data) {
  // পেপার সাইজ ক্লাস আপডেট
  printSheet.className = `print-sheet paper-${data.paperSize}`;

  // গ্রিড কলাম ও স্টিকার স্কেল আপডেট
  document.documentElement.style.setProperty('--cols', data.columnsCount);
  document.documentElement.style.setProperty('--sticker-scale', Number(data.stickerScale) / 100);

  // টুলবার তথ্য আপডেট
  sheetInfo.textContent = `পেপার: ${data.paperSize} | প্রতি সারিতে ${data.columnsCount}টি স্টিকার | মোট ${data.stickerCount}টি`;

  const mfgFormatted = formatDateDMY(data.mfgDate);
  const expFormatted = formatDateDMY(data.expDate);
  const barcodePayload = buildBarcodePayload(data);

  // কন্টেইনার পরিষ্কার করা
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

  // প্রতিটি স্টিকারে অটোমেটিক বারকোড আঁকা
  const svgs = printSheet.querySelectorAll('.barcode-svg');
  svgs.forEach((svg) => {
    try {
      JsBarcode(svg, barcodePayload, {
        format: 'CODE128',
        lineColor: '#1a1515',
        width: 1.1,
        height: 26,
        displayValue: false,
        margin: 0
      });
    } catch (e) {
      // ফলব্যাক যদি কোনো কারণে পেলোড বড় হয়
      JsBarcode(svg, `${data.productPrice}-${mfgFormatted}`, {
        format: 'CODE128',
        lineColor: '#1a1515',
        width: 1.2,
        height: 26,
        displayValue: false,
        margin: 0
      });
    }
  });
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
});

// কাস্টমাইজেশন কন্ট্রোল পরিবর্তনে তাৎক্ষণিক লাইভ আপডেট ও সেভ
[paperSelect, columnsSelect, countInput, borderCheckbox].forEach((el) => {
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

// প্রিন্ট বাটন
printBtn.addEventListener('click', () => {
  const currentData = getFormData();
  saveData(currentData);
  renderLabels(currentData);
  window.print();
});

// রিসেট বাটন
resetBtn.addEventListener('click', () => {
  localStorage.removeItem(STORAGE_KEY);
  populateForm(defaultData);
  renderLabels(defaultData);
});

// পেজ লোড হলেই LocalStorage থেকে আগের ডেটা লোড ও রেন্ডার
document.addEventListener('DOMContentLoaded', () => {
  const initialData = loadSavedData();
  populateForm(initialData);
  renderLabels(initialData);
});