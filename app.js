
/* GESTION DES VERSEMENTS VÉHICULE
   Lugozi Tech — Version 2.1.0
*/
'use strict';

const $ = (s, r=document) => r.querySelector(s);

const KEY = 'gvv_data_v1';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};

const uid = () => (
  window.crypto?.randomUUID
    ? crypto.randomUUID()
    : 'gvv-' + Date.now() + '-' + Math.random().toString(36).slice(2)
);

const emptyData = () => ({
  drivers: [],
  vehicles: [],
  payments: [],
  expenses: [],
  revenues: [],
  maintenance: [],
  settings: {
    language: 'fr',
    exchangeRate: '',
    dailyAmounts: {},
    dailyCurrencies: {}
  }
});

function normalizeData(raw) {
  const base = emptyData();
  if (!raw || typeof raw !== 'object') return base;

  for (const k of [
    'drivers','vehicles','payments',
    'expenses','revenues','maintenance'
  ]) {
    base[k] = Array.isArray(raw[k]) ? raw[k] : [];
  }

  base.settings = {
    ...base.settings,
    ...(raw.settings || {})
  };

  base.settings.dailyAmounts =
    base.settings.dailyAmounts || {};

  base.settings.dailyCurrencies =
    base.settings.dailyCurrencies || {};

  return base;
}

let db;

try {
  db = normalizeData(JSON.parse(localStorage.getItem(KEY)));
} catch (e) {
  db = emptyData();
}

let lang = ['fr','en','sw'].includes(db.settings.language)
  ? db.settings.language
  : 'fr';

let currentPage = 'home';
let searchTerm = '';

const translations = {
fr: {
  home:'Accueil', drivers:'Conducteurs', vehicles:'Véhicules',
  payments:'Versements', finance:'Comptabilité', more:'Menu',
  dashboard:'Tableau de bord', add:'Ajouter', save:'Enregistrer',
  cancel:'Annuler', delete:'Supprimer', close:'Fermer',
  name:'Nom complet', type:'Type', rider:'Motard',
  driver:'Chauffeur', phone:'Téléphone facultatif',
  address:'Adresse facultative', plate:'Plaque',
  brand:'Marque', model:'Modèle', date:'Date',
  status:'Statut', active:'Actif', suspended:'Suspendu',
  amount:'Montant', currency:'Monnaie', method:'Mode de paiement',
  cash:'Cash', mobile:'Mobile Money', note:'Note facultative',
  daily:'Montant journalier', received:'Reçu aujourd’hui',
  paid:'A payé', unpaid:'Pas encore payé',
  remaining:'Reste à payer', partial:'Paiement partiel',
  expense:'Dépense', revenue:'Autre recette',
  maintenance:'Entretien et réparation',
  category:'Catégorie', description:'Description',
  cost:'Coût', reports:'Rapports', settings:'Paramètres',
  language:'Langue', exchange:'Taux USD/CDF',
  backup:'Sauvegarder les données',
  restore:'Restaurer une sauvegarde',
  about:'À propos', guide:'Guide d’utilisation',
  share:'Partager l’application', receipt:'Voir le reçu',
  print:'Imprimer / PDF', totalPayments:'Total des versements',
  totalExpenses:'Total des dépenses', totalRevenue:'Autres recettes',
  balance:'Solde recettes - dépenses',
  noDriver:'Ajoutez d’abord un conducteur.',
  noVehicle:'Ajoutez d’abord un véhicule.',
  required:'Veuillez remplir les champs obligatoires.',
  invalidAmount:'Saisissez un montant supérieur à zéro.',
  duplicatePlate:'Cette plaque existe déjà.',
  confirmDelete:'Confirmer la suppression ?',
  backupWarning:'Les données sont enregistrées sur cet appareil. Faites régulièrement une sauvegarde.',
  creator:'Concepteur', version:'Version'
},
en: {
  home:'Home', drivers:'Drivers', vehicles:'Vehicles',
  payments:'Payments', finance:'Accounting', more:'Menu',
  dashboard:'Dashboard', add:'Add', save:'Save',
  cancel:'Cancel', delete:'Delete', close:'Close',
  name:'Full name', type:'Type', rider:'Motorcycle rider',
  driver:'Driver', phone:'Phone (optional)',
  address:'Address (optional)', plate:'Plate number',
  brand:'Brand', model:'Model', date:'Date',
  status:'Status', active:'Active', suspended:'Suspended',
  amount:'Amount', currency:'Currency', method:'Payment method',
  cash:'Cash', mobile:'Mobile Money', note:'Optional note',
  daily:'Daily amount', received:'Received today',
  paid:'Paid', unpaid:'Not yet paid',
  remaining:'Remaining', partial:'Partial payment',
  expense:'Expense', revenue:'Other income',
  maintenance:'Maintenance and repairs',
  category:'Category', description:'Description',
  cost:'Cost', reports:'Reports', settings:'Settings',
  language:'Language', exchange:'USD/CDF rate',
  backup:'Back up data', restore:'Restore backup',
  about:'About', guide:'User guide',
  share:'Share app', receipt:'View receipt',
  print:'Print / PDF', totalPayments:'Total payments',
  totalExpenses:'Total expenses', totalRevenue:'Other income',
  balance:'Income - expenses balance',
  noDriver:'Add a driver first.',
  noVehicle:'Add a vehicle first.',
  required:'Please complete required fields.',
  invalidAmount:'Enter an amount greater than zero.',
  duplicatePlate:'This plate already exists.',
  confirmDelete:'Confirm deletion?',
  backupWarning:'Data is stored on this device. Back it up regularly.',
  creator:'Developer', version:'Version'
},
sw: {
  home:'Mwanzo', drivers:'Madereva', vehicles:'Magari',
  payments:'Malipo', finance:'Hesabu', more:'Menyu',
  dashboard:'Dashibodi', add:'Ongeza', save:'Hifadhi',
  cancel:'Ghairi', delete:'Futa', close:'Funga',
  name:'Jina kamili', type:'Aina', rider:'Dereva wa pikipiki',
  driver:'Dereva', phone:'Simu (hiari)',
  address:'Anwani (hiari)', plate:'Namba ya usajili',
  brand:'Chapa', model:'Muundo', date:'Tarehe',
  status:'Hali', active:'Anafanya kazi', suspended:'Amesimamishwa',
  amount:'Kiasi', currency:'Sarafu', method:'Njia ya malipo',
  cash:'Taslimu', mobile:'Mobile Money', note:'Maelezo (hiari)',
  daily:'Kiasi cha kila siku', received:'Yaliyopokelewa leo',
  paid:'Amelipa', unpaid:'Bado hajalipa',
  remaining:'Salio', partial:'Malipo ya sehemu',
  expense:'Gharama', revenue:'Mapato mengine',
  maintenance:'Matengenezo',
  category:'Aina', description:'Maelezo',
  cost:'Gharama', reports:'Ripoti', settings:'Mipangilio',
  language:'Lugha', exchange:'Kiwango cha USD/CDF',
  backup:'Hifadhi data', restore:'Rejesha nakala',
  about:'Kuhusu', guide:'Mwongozo',
  share:'Shiriki programu', receipt:'Ona risiti',
  print:'Chapisha / PDF', totalPayments:'Jumla ya malipo',
  totalExpenses:'Jumla ya gharama', totalRevenue:'Mapato mengine',
  balance:'Mapato - gharama',
  noDriver:'Ongeza dereva kwanza.',
  noVehicle:'Ongeza gari kwanza.',
  required:'Jaza sehemu zinazohitajika.',
  invalidAmount:'Weka kiasi kinachozidi sifuri.',
  duplicatePlate:'Namba hii tayari ipo.',
  confirmDelete:'Unathibitisha kufuta?',
  backupWarning:'Data huhifadhiwa kwenye kifaa hiki. Hifadhi nakala mara kwa mara.',
  creator:'Mtengenezaji', version:'Toleo'
}
};

const t = key =>
  translations[lang]?.[key] ||
  translations.fr[key] ||
  key;

const esc = value => String(value ?? '').replace(
  /[&<>"']/g,
  c => ({
    '&':'&amp;',
    '<':'&lt;',
    '>':'&gt;',
    '"':'&quot;',
    "'":'&#39;'
  }[c])
);

const money = (value, currency='CDF') =>
  `${Number(value || 0).toLocaleString(
    lang === 'en' ? 'en-US' : 'fr-FR',
    {maximumFractionDigits:2}
  )} ${currency}`;

function persist() {
  localStorage.setItem(KEY, JSON.stringify(db));
}

function save() {
  persist();
  render();
}

function sum(items, currency) {
  return items
    .filter(x => x.currency === currency)
    .reduce((total,x) => total + Number(x.amount || 0), 0);
}

function driverName(id) {
  return db.drivers.find(d => d.id === id)?.name || '—';
}

function driverDaily(id) {
  return Number(db.settings.dailyAmounts[id] || 0);
}

function paidFor(id, date, currency) {
  return db.payments
    .filter(p =>
      p.driverId === id &&
      p.date === date &&
      p.currency === currency
    )
    .reduce((total,p) => total + Number(p.amount || 0), 0);
}

function field(label, name, type='text', value='', required=false, extra='') {
  return `
    <div class="field">
      <label>${esc(label)}${required?' *':''}</label>
      <input name="${name}" type="${type}"
        value="${esc(value)}"
        ${required?'required':''} ${extra}>
    </div>
  `;
}

function currencySelect() {
  return `
    <div class="field">
      <label>${t('currency')}</label>
      <select name="currency">
        <option value="CDF">CDF</option>
        <option value="USD">USD</option>
      </select>
    </div>
  `;
}

function modal(title, content) {
  const root = $('#modalRoot');
  if (!root) {
    alert('Élément modalRoot introuvable dans index.html.');
    return;
  }

  root.innerHTML = `
    <div class="modal" id="activeModal">
      <div class="sheet">
        <div class="sheethead">
          <h3>${esc(title)}</h3>
          <button type="button" class="x"
            onclick="closeModal()">×</button>
        </div>
        ${content}
      </div>
    </div>
  `;

  $('#activeModal').addEventListener('click', e => {
    if (e.target.id === 'activeModal') closeModal();
  });
}

function closeModal() {
  const root = $('#modalRoot');
  if (root) root.innerHTML = '';
}

function pageTitle(title, subtitle='') {
  return `
    <div class="welcome">
      <h2>${esc(title)}</h2>
      ${subtitle ? `<div class="muted">${esc(subtitle)}</div>` : ''}
    </div>
  `;
}

function emptyMessage(message='Aucun élément enregistré.') {
  return `<div class="empty">${esc(message)}</div>`;
}

function addDriver() {
  modal(t('drivers'), `
    <form id="driverForm">
      <div class="formgrid">
        ${field(t('name'),'name','text','',true)}

        <div class="field">
          <label>${t('type')}</label>
          <select name="type">
            <option value="Motard">${t('rider')}</option>
            <option value="Chauffeur">${t('driver')}</option>
          </select>
        </div>

        <div class="field">
          <label>${t('status')}</label>
          <select name="status">
            <option value="Actif">${t('active')}</option>
            <option value="Suspendu">${t('suspended')}</option>
          </select>
        </div>

        ${field(t('phone'),'phone')}
        ${field(t('address'),'address')}
        ${field(t('plate'),'plate')}
        ${field(t('brand'),'brand')}
        ${field(t('model'),'model')}
        ${field('Date de début','start','date',today())}
      </div>

      <div class="rowbtn">
        <button class="primary">${t('save')}</button>
        <button type="button" class="secondary"
          onclick="closeModal()">${t('cancel')}</button>
      </div>
    </form>
  `);

  $('#driverForm').onsubmit = e => {
    e.preventDefault();

    const d = Object.fromEntries(new FormData(e.currentTarget));
    d.name = d.name.trim();

    if (!d.name) {
      alert(t('required'));
      return;
    }

    d.id = uid();
    db.drivers.push(d);

    if (d.plate) {
      const exists = db.vehicles.some(v =>
        String(v.plate).toLowerCase() === d.plate.toLowerCase()
      );

      if (!exists) {
        db.vehicles.push({
          id:uid(),
          plate:d.plate,
          brand:d.brand,
          model:d.model,
          driverId:d.id
        });
      }
    }

    closeModal();
    save();
  };
}

function addVehicle() {
  modal(t('vehicles'), `
    <form id="vehicleForm">
      <div class="formgrid">
        ${field(t('plate'),'plate','text','',true)}
        ${field(t('brand'),'brand')}
        ${field(t('model'),'model')}

        <div class="field">
          <label>${t('driver')}</label>
          <select name="driverId">
            <option value="">—</option>
            ${db.drivers.map(d => `
              <option value="${esc(d.id)}">${esc(d.name)}</option>
            `).join('')}
          </select>
        </div>
      </div>

      <div class="rowbtn">
        <button class="primary">${t('save')}</button>
        <button type="button" class="secondary"
          onclick="closeModal()">${t('cancel')}</button>
      </div>
    </form>
  `);

  $('#vehicleForm').onsubmit = e => {
    e.preventDefault();

    const v = Object.fromEntries(new FormData(e.currentTarget));
    v.plate = v.plate.trim();

    if (!v.plate) {
      alert(t('required'));
      return;
    }

    if (db.vehicles.some(x =>
      x.plate.toLowerCase() === v.plate.toLowerCase()
    )) {
      alert(t('duplicatePlate'));
      return;
    }

    v.id = uid();
    db.vehicles.push(v);

    closeModal();
    save();
  };
}

function addPayment(driverId='') {
  if (!db.drivers.length) {
    alert(t('noDriver'));
    return;
  }

  modal(t('payments'), `
    <form id="paymentForm">
      <div class="formgrid">

        <div class="field full">
          <label>${t('driver')}</label>
          <select name="driverId" id="payDriver" required>
            <option value="">—</option>
            ${db.drivers.map(d => `
              <option value="${esc(d.id)}"
                ${d.id===driverId?'selected':''}>
                ${esc(d.name)}
              </option>
            `).join('')}
          </select>
        </div>

        ${field(t('date'),'date','date',today(),true)}
        ${field(t('amount'),'amount','number','',true,
          'min="0.01" step="0.01"')}
        ${currencySelect()}

        <div class="field">
          <label>${t('method')}</label>
          <select name="method">
            <option value="Cash">${t('cash')}</option>
            <option value="Mobile Money">${t('mobile')}</option>
          </select>
        </div>

        ${field(t('note'),'note')}

        <div class="field full" id="paymentInfo"></div>
      </div>

      <div class="rowbtn">
        <button class="primary">${t('save')}</button>
        <button type="button" class="secondary"
          onclick="closeModal()">${t('cancel')}</button>
      </div>
    </form>
  `);

  const updateInfo = () => {
    const id = $('#payDriver').value;
    const date = $('#paymentForm [name="date"]').value;
    const currency = $('#paymentForm [name="currency"]').value;

    const target = driverDaily(id);
    const paid = paidFor(id,date,currency);

    $('#paymentInfo').innerHTML = target
      ? `<div class="notice">
          ${t('daily')}: <b>${money(target,currency)}</b><br>
          ${t('paid')}: ${money(paid,currency)}<br>
          ${t('remaining')}: ${money(Math.max(0,target-paid),currency)}
        </div>`
      : `<div class="notice">Montant journalier non configuré.</div>`;
  };

  $('#paymentForm').addEventListener('change',updateInfo);
  $('#paymentForm').addEventListener('input',updateInfo);
  updateInfo();

  $('#paymentForm').onsubmit = e => {
    e.preventDefault();

    const p = Object.fromEntries(new FormData(e.currentTarget));
    p.amount = Number(p.amount);

    if (!p.driverId || !(p.amount > 0)) {
      alert(t('invalidAmount'));
      return;
    }

    p.id = uid();
    p.createdAt = new Date().toISOString();

    db.payments.push(p);

    closeModal();
    save();
  };
}

function configureDaily(driverId) {
  const d = db.drivers.find(x => x.id === driverId);
  if (!d) return;

  const oldCurrency =
    db.settings.dailyCurrencies[driverId] || 'CDF';

  modal(t('daily'), `
    <form id="dailyForm">
      <p><b>${esc(d.name)}</b></p>

      ${field(t('daily'),'amount','number',
        driverDaily(driverId),false,'min="0" step="0.01"')}

      <div class="field">
        <label>${t('currency')}</label>
        <select name="currency">
          <option value="CDF" ${oldCurrency==='CDF'?'selected':''}>CDF</option>
          <option value="USD" ${oldCurrency==='USD'?'selected':''}>USD</option>
        </select>
      </div>

      <div class="rowbtn">
        <button class="primary">${t('save')}</button>
        <button type="button" class="secondary"
          onclick="closeModal()">${t('cancel')}</button>
      </div>
    </form>
  `);

  $('#dailyForm').onsubmit = e => {
    e.preventDefault();

    const f = Object.fromEntries(new FormData(e.currentTarget));
    const amount = Number(f.amount || 0);

    if (amount < 0 || !Number.isFinite(amount)) {
      alert(t('invalidAmount'));
      return;
    }

    db.settings.dailyAmounts[driverId] = amount;
    db.settings.dailyCurrencies[driverId] = f.currency;

    closeModal();
    save();
  };
}

function driverStatus(d, date=today()) {
  const currency =
    db.settings.dailyCurrencies[d.id] || 'CDF';

  const target = driverDaily(d.id);
  const paid = paidFor(d.id,date,currency);

  return {
    currency,
    target,
    paid,
    remaining:Math.max(0,target-paid),
    status:!target
      ? 'Non configuré'
      : paid >= target
        ? t('paid')
        : paid > 0
          ? t('partial')
          : t('unpaid')
  };
}

function deleteItem(collection,id) {
  if (!Array.isArray(db[collection])) return;

  if (!confirm(t('confirmDelete'))) return;

  db[collection] = db[collection].filter(x => x.id !== id);

  save();
}

function addExpense() {
  modal(t('expense'), `
    <form id="expenseForm">
      <div class="formgrid">
        ${field(t('date'),'date','date',today(),true)}
        ${field(t('amount'),'amount','number','',true,
          'min="0.01" step="0.01"')}
        ${currencySelect()}

        <div class="field">
          <label>${t('category')}</label>
          <select name="category">
            <option>Carburant</option>
            <option>Réparation</option>
            <option>Entretien</option>
            <option>Pièces</option>
            <option>Autre</option>
          </select>
        </div>

        <div class="field full">
          <label>${t('description')}</label>
          <input name="description">
        </div>
      </div>

      <div class="rowbtn">
        <button class="primary">${t('save')}</button>
        <button type="button" class="secondary"
          onclick="closeModal()">${t('cancel')}</button>
      </div>
    </form>
  `);

  $('#expenseForm').onsubmit = e => {
    e.preventDefault();

    const x = Object.fromEntries(new FormData(e.currentTarget));
    x.amount = Number(x.amount);

    if (!(x.amount > 0)) {
      alert(t('invalidAmount'));
      return;
    }

    x.id = uid();
    db.expenses.push(x);

    closeModal();
    save();
  };
}

function addRevenue() {
  modal(t('revenue'), `
    <form id="revenueForm">
      <div class="formgrid">
        ${field(t('date'),'date','date',today(),true)}
        ${field(t('amount'),'amount','number','',true,
          'min="0.01" step="0.01"')}
        ${currencySelect()}

        <div class="field full">
          <label>${t('description')}</label>
          <input name="description">
        </div>
      </div>

      <div class="rowbtn">
        <button class="primary">${t('save')}</button>
        <button type="button" class="secondary"
          onclick="closeModal()">${t('cancel')}</button>
      </div>
    </form>
  `);

  $('#revenueForm').onsubmit = e => {
    e.preventDefault();

    const x = Object.fromEntries(new FormData(e.currentTarget));
    x.amount = Number(x.amount);

    if (!(x.amount > 0)) {
      alert(t('invalidAmount'));
      return;
    }

    x.id = uid();
    db.revenues.push(x);

    closeModal();
    save();
  };
}

function addMaintenance() {
  if (!db.vehicles.length) {
    alert(t('noVehicle'));
    return;
  }

  modal(t('maintenance'), `
    <form id="maintenanceForm">
      <div class="formgrid">
        <div class="field full">
          <label>${t('vehicles')}</label>
          <select name="vehicleId">
            ${db.vehicles.map(v => `
              <option value="${esc(v.id)}">
                ${esc(v.plate)} — ${esc(v.brand||'')}
              </option>
            `).join('')}
          </select>
        </div>

        ${field(t('date'),'date','date',today(),true)}
        ${field('Intervention','kind','text','',true)}
        ${field(t('cost'),'amount','number','',true,
          'min="0" step="0.01"')}
        ${currencySelect()}

        <div class="field full">
          <label>${t('description')}</label>
          <input name="description">
        </div>
      </div>

      <div class="rowbtn">
        <button class="primary">${t('save')}</button>
            <button type="button" class="secondary"
          onclick="closeModal()">${t('cancel')}</button>
      </div>
    </form>
  `);

  $('#maintenanceForm').onsubmit = e => {
    e.preventDefault();

    const x = Object.fromEntries(new FormData(e.currentTarget));
    x.amount = Number(x.amount);

    if (x.amount < 0 || !Number.isFinite(x.amount)) {
      alert(t('invalidAmount'));
      return;
    }

    x.id = uid();
    db.maintenance.push(x);

    db.expenses.push({
      id:uid(),
      date:x.date,
      amount:x.amount,
      currency:x.currency,
      category:'Maintenance',
      description:x.kind + ' ' + (x.description || ''),
      vehicleId:x.vehicleId
    });

    closeModal();
    save();
  };
}

function receipt(id) {
  const p = db.payments.find(x => x.id === id);
  if (!p) return;

  const d = db.drivers.find(x => x.id === p.driverId);
  const v = db.vehicles.find(x => x.id === p.vehicleId);

  const dateTime = p.createdAt
    ? new Date(p.createdAt).toLocaleString('fr-FR')
    : p.date;

  const receiptNumber = p.id;

  modal('Reçu de versement', `
    <div class="receipt" id="receiptContent">
      <h2>GESTION DES VERSEMENTS VÉHICULE</h2>
      <h3>REÇU DE VERSEMENT</h3>
      <p><b>Numéro :</b> ${esc(receiptNumber)}</p>
      <p><b>Date du versement :</b> ${esc(p.date)}</p>
      <p><b>Date et heure d'enregistrement :</b>
        ${esc(dateTime)}</p>
      <hr>
      <p><b>Conducteur :</b> ${esc(d?.name || '—')}</p>
      <p><b>Téléphone :</b> ${esc(d?.phone || '—')}</p>
      <p><b>Véhicule :</b> ${esc(v?.plate || '—')}</p>
      <p><b>Montant versé :</b>
        ${esc(money(p.amount,p.currency))}</p>
      <p><b>Mode de paiement :</b> ${esc(p.method || '—')}</p>
      <h3>${p.method === 'Cash' ? 'PAYÉ CASH' : 'PAYÉ MOBILE'}</h3>
      <hr>
      <p>Merci pour votre versement.</p>
      <p>Conservez ce reçu comme preuve de paiement.</p>
      <p><b>Lugozi Tech</b></p>
    </div>
    <div class="rowbtn">
      <button class="primary" onclick="window.print()">
        Imprimer / PDF
      </button>
      <button class="secondary" onclick="closeModal()">
        Fermer
      </button>
    </div>
  `);
}

function report() {
  const currencies = ['CDF','USD'];

  return currencies.map(currency => {
    const payments = sum(db.payments,currency);
    const revenues = sum(db.revenues,currency);
    const expenses = sum(db.expenses,currency);

    return {
      currency,
      payments,
      revenues,
      expenses,
      balance:payments + revenues - expenses
    };
  });
}

function backup() {
  const data = JSON.stringify(db,null,2);
  const blob = new Blob([data],{
    type:'application/json'
  });

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');

  a.href = url;
  a.download = 'gestion-versements-sauvegarde-' +
    today() + '.json';

  document.body.appendChild(a);
  a.click();
  a.remove();

  URL.revokeObjectURL(url);
}

function restoreFile(file) {
  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const restored = normalizeData(
        JSON.parse(reader.result)
      );

      if (!confirm(
        'La restauration remplacera les données actuellement enregistrées. Continuer ?'
      )) return;

      db = restored;

      lang = ['fr','en','sw'].includes(db.settings.language)
        ? db.settings.language
        : 'fr';

      save();
      alert('Sauvegarde restaurée avec succès.');
    } catch (error) {
      alert('Fichier de sauvegarde invalide ou endommagé.');
    }
  };

  reader.readAsText(file);
}

function shareApp() {
  const url = window.location.href;
  const message =
    'Découvrez GESTION DES VERSEMENTS VÉHICULE : ' + url;

  if (navigator.share) {
    navigator.share({
      title:'GESTION DES VERSEMENTS VÉHICULE',
      text:message,
      url
    }).catch(() => {});
  } else if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(message)
      .then(() => alert('Lien copié. Vous pouvez le partager.'));
  } else {
    prompt('Copiez ce lien pour le partager :',url);
  }
}

function settings() {
  modal('Paramètres', `
    <form id="settingsForm">
      <div class="field">
        <label>Langue de l'application</label>
        <select name="language">
          <option value="fr" ${lang==='fr'?'selected':''}>Français</option>
          <option value="en" ${lang==='en'?'selected':''}>English</option>
          <option value="sw" ${lang==='sw'?'selected':''}>Kiswahili</option>
        </select>
      </div>

      ${field('Taux de change USD / CDF','exchangeRate',
        'number',db.settings.exchangeRate || '',false,
        'min="0" step="0.01"')}

      <div class="rowbtn">
        <button class="primary">Enregistrer</button>
        <button type="button" class="secondary"
          onclick="closeModal()">Fermer</button>
      </div>
    </form>
  `);

  $('#settingsForm').onsubmit = e => {
    e.preventDefault();

    const f = Object.fromEntries(new FormData(e.currentTarget));

    db.settings.language = f.language;
    db.settings.exchangeRate = Number(f.exchangeRate || 0);

    lang = f.language;

    closeModal();
    save();
  };
}

function showAbout() {
  modal('À propos de l’application', `
    <h3>GESTION DES VERSEMENTS VÉHICULE</h3>

    <p>
      Cette application permet de gérer les conducteurs,
      les véhicules, les versements journaliers, les paiements
      partiels, les dépenses et les recettes.
    </p>
        <p>
      Elle aide le propriétaire à suivre les sommes attendues,
      les montants déjà versés et les soldes restant à payer.
    </p>

    <p><b>Concepteur :</b> Ir Jean-Paul Lugozi</p>
    <p><b>Formation :</b> Ingénieur en informatique de gestion</p>
    <p><b>Structure :</b> Lugozi Tech</p>
    <p><b>WhatsApp :</b> +243 814544642</p>
    <p><b>Email :</b> johnjohnlugozi@gmail.com</p>

    <p>Vous pouvez partager cette application avec vos proches
      et d'autres gestionnaires de véhicules.</p>

    <div class="rowbtn">
      <button class="primary" onclick="shareApp()">
        Partager l'application
      </button>
      <button class="secondary" onclick="closeModal()">
        Fermer
      </button>
    </div>
  `);
}

function showGuide() {
  modal('Guide d’utilisation', `
    <h3>1. Ajouter un conducteur</h3>
    <p>Enregistrez le nom du conducteur et ses coordonnées.
      L'adresse, le téléphone et la plaque peuvent être facultatifs
      dans sa fiche.</p>

    <h3>2. Ajouter un véhicule</h3>
    <p>Enregistrez chaque véhicule avec sa plaque
      d'immatriculation.</p>

    <h3>3. Définir le versement journalier</h3>
    <p>Dans la rubrique Conducteurs, choisissez le montant
      journalier demandé à chaque conducteur et sa monnaie.</p>

    <h3>4. Enregistrer les versements</h3>
    <p>Enregistrez chaque paiement. Les paiements partiels
      sont pris en compte dans le calcul du solde.</p>

    <h3>5. Gérer les finances</h3>
    <p>Ajoutez les dépenses, les recettes et les entretiens
      des véhicules.</p>

    <h3>6. Sauvegarder les données</h3>
    <p>Utilisez la sauvegarde pour conserver une copie
      de vos informations. Vous pourrez la restaurer plus tard.</p>

    <p><b>Important :</b> les données sont conservées dans
      le navigateur de cet appareil. Faites régulièrement
      une sauvegarde.</p>

    <button class="primary" onclick="closeModal()">Fermer</button>
  `);
}

function homePage() {
  const date = today();

  const totalDrivers = db.drivers.length;
  const totalVehicles = db.vehicles.length;

  let expectedCDF = 0;
  let expectedUSD = 0;
  let paidCDF = 0;
  let paidUSD = 0;

  db.drivers.forEach(d => {
    const s = driverStatus(d,date);

    if (s.currency === 'CDF') {
      expectedCDF += s.target;
      paidCDF += s.paid;
    } else {
      expectedUSD += s.target;
      paidUSD += s.paid;
    }
  });

  return `
    <div class="card">
      <h2>Tableau de bord</h2>
      <p>Date : ${esc(date)}</p>
    </div>

    <div class="grid">
      <div class="card">
        <h3>Conducteurs</h3>
        <h2>${totalDrivers}</h2>
      </div>
      <div class="card">
        <h3>Véhicules</h3>
        <h2>${totalVehicles}</h2>
      </div>
    </div>

    <div class="card">
      <h3>Versements du jour</h3>
      <p><b>Attendu en CDF :</b> ${money(expectedCDF,'CDF')}</p>
      <p><b>Versé en CDF :</b> ${money(paidCDF,'CDF')}</p>
      <p><b>Attendu en USD :</b> ${money(expectedUSD,'USD')}</p>
      <p><b>Versé en USD :</b> ${money(paidUSD,'USD')}</p>
    </div>

    <div class="card">
      <h3>Actions rapides</h3>
      <div class="rowbtn">
        <button class="primary" onclick="addPayment()">
          Nouveau versement
        </button>
        <button class="secondary" onclick="addDriver()">
          Ajouter conducteur
        </button>
      </div>
    </div>
  `;
}

function driversPage() {
  const list = db.drivers.filter(d =>
    String(d.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    String(d.phone || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return `
    <div class="card">
      <h2>Conducteurs</h2>
      <input placeholder="Rechercher un conducteur..."
        value="${esc(searchTerm)}"
        oninput="searchTerm=this.value;render()">
      <button class="primary" onclick="addDriver()">
        Ajouter un conducteur
      </button>
    </div>

    ${list.map(d => {
      const s = driverStatus(d);

      return `
        <div class="card">
          <h3>${esc(d.name || 'Sans nom')}</h3>
          <p>Téléphone : ${esc(d.phone || '—')}</p>
          <p>Adresse : ${esc(d.address || '—')}</p>
          <p>Véhicule : ${esc(d.plate || '—')}</p>
          <p>Objectif journalier :
            ${s.target ? money(s.target,s.currency) : 'Non configuré'}
          </p>
          <p>Versé aujourd'hui : ${money(s.paid,s.currency)}</p>
          <p>Reste : ${money(s.remaining,s.currency)}</p>

          <div class="rowbtn">
            <button class="primary"
              onclick="configureDaily('${esc(d.id)}')">
              Montant journalier
            </button>
            <button class="secondary"
              onclick="addPayment('${esc(d.id)}')">
              Enregistrer paiement
            </button>
            <button class="danger"
              onclick="deleteItem('drivers','${esc(d.id)}')">
              Supprimer
            </button>
          </div>
        </div>
      `;
    }).join('') || '<div class="card">Aucun conducteur enregistré.</div>'}
  `;
}

function vehiclesPage() {
  return `
    <div class="card">
      <h2>Véhicules</h2>
      <button class="primary" onclick="addVehicle()">
        Ajouter un véhicule
      </button>
    </div>

    ${db.vehicles.map(v => `
      <div class="card">
        <h3>${esc(v.plate || 'Sans plaque')}</h3>
        <p>Marque : ${esc(v.brand || '—')}</p>
        <p>Conducteur : ${esc(driverName(v.driverId))}</p>
        <button class="danger"
          onclick="deleteItem('vehicles','${esc(v.id)}')">
          Supprimer
        </button>
      </div>
    `).join('') || '<div class="card">Aucun véhicule enregistré.</div>'}
  `;
}

function paymentsPage() {
  const list = [...db.payments].sort((a,b) =>
    String(b.createdAt || b.date).localeCompare(
      String(a.createdAt || a.date)
    )
  );

  return `
    <div class="card">
      <h2>Versements</h2>
      <button class="primary" onclick="addPayment()">
        Nouveau versement
      </button>
    </div>

    ${list.map(p => `
      <div class="card">
        <h3>${esc(driverName(p.driverId))}</h3>
        <p>Date : ${esc(p.date || '—')}</p>
        <p>Montant : ${money(p.amount,p.currency)}</p>
        <p>Mode : ${esc(p.method || '—')}</p>

        <div class="rowbtn">
          <button class="secondary"
            onclick="receipt('${esc(p.id)}')">
            Voir le reçu
          </button>
          <button class="danger"
            onclick="deleteItem('payments','${esc(p.id)}')">
            Supprimer
          </button>
        </div>
      </div>
    `).join('') || '<div class="card">Aucun versement enregistré.</div>'}
  `;
}

function financePage() {
  const rows = report();

  return `
    <div class="card">
      <h2>Finances et comptabilité</h2>
      <div class="rowbtn">
        <button class="primary" onclick="addExpense()">
          Ajouter dépense
        </button>
        <button class="secondary" onclick="addRevenue()">
          Ajouter recette
        </button>
        <button class="secondary" onclick="addMaintenance()">
          Entretien véhicule
        </button>
      </div>
    </div>

    ${rows.map(r => `
      <div class="card">
        <h3>Résumé ${r.currency}</h3>
        <p>Versements : ${money(r.payments,r.currency)}</p>
        <p>Autres recettes : ${money(r.revenues,r.currency)}</p>
        <p>Dépenses : ${money(r.expenses,r.currency)}</p>
        <h3>Solde : ${money(r.balance,r.currency)}</h3>
      </div>
    `).join('')}

    <div class="card">
      <h3>Dépenses enregistrées</h3>
      ${db.expenses.map(x => `
        <p>${esc(x.date)} — ${esc(x.category || '')} :
          ${money(x.amount,x.currency)}</p>
      `).join('') || '<p>Aucune dépense.</p>'}
    </div>

    <div class="card">
      <h3>Autres recettes</h3>
      ${db.revenues.map(x => `
        <p>${esc(x.date)} — ${esc(x.description || '')} :
          ${money(x.amount,x.currency)}</p>
      `).join('') || '<p>Aucune recette.</p>'}
    </div>
  `;
}

function morePage() {
  return `
    <div class="card">
      <h2>Autres fonctions</h2>
      <button class="primary" onclick="settings()">Paramètres</button>
      <button class="secondary" onclick="backup()">Sauvegarder les données</button>

      <div class="field">
        <label>Restaurer une sauvegarde JSON</label>
        <input type="file" accept=".json,application/json"
          onchange="restoreFile(this.files[0])">
      </div>

      <button class="secondary" onclick="showGuide()">
        Guide d'utilisation
      </button>
      <button class="secondary" onclick="showAbout()">
        À propos
      </button>
      <button class="secondary" onclick="shareApp()">
        Partager l'application
      </button>
    </div>

    <div class="card">
      <h3>Gestion des versements véhicule</h3>
      <p>Une solution de gestion par Lugozi Tech.</p>
    </div>
  `;
}

function render() {
  const app = $('#app');
  if (!app) return;

  const pages = {
    home:homePage,
    drivers:driversPage,
    vehicles:vehiclesPage,
    payments:paymentsPage,
    finance:financePage,
    more:morePage
  };

  app.innerHTML = (pages[currentPage] || homePage)();

  const languageSelect = $('#language');
  if (languageSelect) {
    languageSelect.value = lang;
  }
}

function navigate(page) {
  currentPage = page;
  searchTerm = '';
  render();

  document.querySelectorAll('.nav button[data-page]')
    .forEach(button => {
      button.classList.toggle(
        'active',
        button.dataset.page === page
      );
    });
}

function startApp() {
  if (!$('#app')) {
    document.body.innerHTML = '<main id="app"></main>';
  }

  if (!$('#modalRoot')) {
    const root = document.createElement('div');
    root.id = 'modalRoot';
    document.body.appendChild(root);
  }

  document.querySelectorAll('.nav button[data-page]')
    .forEach(button => {
      button.addEventListener('click', () => {
        navigate(button.dataset.page);
      });
    });

  const languageSelect = $('#language');

  if (languageSelect) {
    languageSelect.addEventListener('change', () => {
      lang = languageSelect.value;

      if (!['fr','en','sw'].includes(lang)) {
        lang = 'fr';
      }

      db.settings.language = lang;
      save();
    });
  }

  render();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js')
        .catch(error => {
          console.log('Service worker non disponible',error);
        });
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded',startApp);
} else {
  startApp();
          }
