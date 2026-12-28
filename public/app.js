/* KaamSetu Prayagraj — Admin Panel (vanilla JS, koi build step nahi)
   Backend (port 4100) chal raha ho to live data, warna demo seed data + banner. */
(function () {
  'use strict';
  var API = 'http://' + (location.hostname || 'localhost') + ':4100';
  var ADMIN_EMAIL = 'admin@kaamsetu.in';
  var ADMIN_PASS = 'admin123';

  var state = {
    loggedIn: sessionStorage.getItem('ks-admin') === '1',
    view: 'dashboard',
    connected: false,
    loading: true,
    data: null,
    dirTab: 'workers',
    filters: { dirSearch: '', dirLocality: '', dirSkill: '', dirStatus: '', jobStatus: '', jobLocality: '', jobSearch: '', verFilter: 'pending', disputeFilter: 'all' },
  };

  /* ---------------- helpers ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function inr(n) { return '₹' + Number(n || 0).toLocaleString('en-IN'); }
  function fmtDate(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ', ' +
      d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  }
  var STATUS_LABEL = {
    posted: 'Posted', quotes: 'Quotes aaye', selected: 'Worker Selected', confirmed: 'Confirmed',
    in_progress: 'In Progress', completed: 'Completed', rated: 'Rated',
    payment_settled: 'Payment Settled', cancelled: 'Cancelled',
    pending: 'Pending', approved: 'Approved', rejected: 'Rejected',
    open: 'Open', resolved: 'Resolved', settled: 'Settled', refund: 'Refund',
  };
  function statusChip(s) {
    var cls = 'blue';
    if (['completed', 'payment_settled', 'approved', 'resolved', 'settled', 'rated'].indexOf(s) >= 0) cls = 'green';
    else if (['cancelled', 'rejected', 'refund'].indexOf(s) >= 0) cls = 'red';
    else if (['posted', 'pending', 'open', 'quotes', 'selected'].indexOf(s) >= 0) cls = 'orange';
    return '<span class="chip ' + cls + '">' + esc(STATUS_LABEL[s] || s) + '</span>';
  }
  function toast(msg, isErr) {
    var root = document.getElementById('toast-root');
    var el = document.createElement('div');
    el.className = 'toast' + (isErr ? ' err' : '');
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(function () { el.remove(); }, 4200);
  }
  function api(path, opts) {
    opts = opts || {};
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, opts.timeout || 4000);
    return fetch(API + path, {
      method: opts.method || 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      signal: ctrl.signal,
    }).then(function (r) {
      clearTimeout(timer);
      return r.json().then(function (j) {
        if (!r.ok || j.success === false) throw new Error(j.error || ('HTTP ' + r.status));
        return j.data;
      });
    }).catch(function (e) { clearTimeout(timer); throw e; });
  }

  /* ---------------- demo seed (backend band ho to) ---------------- */
  function daysAgo(n) { var d = new Date(); d.setDate(d.getDate() - n); d.setHours(11, 0, 0, 0); return d.toISOString(); }
  function demoData() {
    var categories = [
      { id: 'cat-construction', name: 'Construction', hindiName: 'निर्माण कार्य', skills: ['Raj Mistri', 'Helper / Labour'], rateMin: 550, rateMax: 900, rateUnit: 'day', rateLabel: 'Mistri ₹700–900/day', active: true },
      { id: 'cat-electrical', name: 'Electrical', hindiName: 'बिजली का काम', skills: ['Electrician'], rateMin: 199, rateMax: 700, rateUnit: 'visit', rateLabel: 'Visit ₹199 se', active: true },
      { id: 'cat-plumbing', name: 'Plumbing', hindiName: 'प्लंबिंग', skills: ['Plumber'], rateMin: 249, rateMax: 800, rateUnit: 'visit', rateLabel: 'Visit ₹249 se', active: true },
      { id: 'cat-finishing', name: 'Home Finishing', hindiName: 'घर की फिनिशिंग', skills: ['Painter', 'Carpenter'], rateMin: 600, rateMax: 1000, rateUnit: 'day', rateLabel: 'Painter ₹600/day', active: true },
      { id: 'cat-appliance', name: 'Appliance Repair', hindiName: 'उपकरण मरम्मत', skills: ['AC Technician'], rateMin: 299, rateMax: 900, rateUnit: 'visit', rateLabel: 'Inspection ₹299', active: true },
      { id: 'cat-other', name: 'Other Services', hindiName: 'अन्य सेवाएँ', skills: ['Cleaner', 'Packer / Mover'], rateMin: 150, rateMax: 500, rateUnit: 'hour', rateLabel: 'Cleaner ₹150/hr', active: true },
    ];
    var areas = ['Civil Lines', 'Naini', 'Jhunsi', 'Katra', 'George Town', 'Kareli', 'Dhoomanganj', 'Phaphamau']
      .map(function (n, i) { return { id: 'area-' + (i + 1), name: n, city: 'Prayagraj', active: true }; });
    var wrows = [
      ['राम कुमार', 'Raj Mistri', 'cat-construction', 'Katra', 800, 'day', 4.8, 132, 12, true, true],
      ['शिव शंकर', 'Raj Mistri', 'cat-construction', 'Phaphamau', 850, 'day', 4.9, 210, 15, true, true],
      ['मोहन लाल', 'Helper / Labour', 'cat-construction', 'Naini', 550, 'day', 4.6, 88, 6, true, true],
      ['सुनील यादव', 'Electrician', 'cat-electrical', 'George Town', 700, 'day', 4.7, 98, 8, true, true],
      ['मोहम्मद इरफ़ान', 'Electrician', 'cat-electrical', 'Kareli', 650, 'day', 4.9, 156, 10, false, true],
      ['अजय कुमार', 'Plumber', 'cat-plumbing', 'Katra', 650, 'visit', 4.7, 121, 9, true, true],
      ['संजय पाल', 'Painter', 'cat-finishing', 'George Town', 600, 'day', 4.6, 93, 11, true, true],
      ['विकास सिंह', 'AC Technician', 'cat-appliance', 'Civil Lines', 499, 'visit', 4.7, 143, 6, true, true],
      ['सुनीता देवी', 'Cleaner', 'cat-other', 'Civil Lines', 150, 'hour', 4.9, 180, 4, true, true],
      ['दिनेश प्रजापति', 'Raj Mistri', 'cat-construction', 'Jhunsi', 750, 'day', 0, 0, 15, true, false],
      ['इमरान अली', 'Electrician', 'cat-electrical', 'Kareli', 600, 'day', 0, 0, 7, true, false],
      ['पवन कुमार', 'Plumber', 'cat-plumbing', 'Phaphamau', 600, 'visit', 0, 0, 8, true, false],
    ];
    var workers = wrows.map(function (r, i) {
      var cat = categories.filter(function (c) { return c.id === r[2]; })[0];
      return {
        id: 'worker-' + (i + 1), role: 'worker', name: r[0], skill: r[1], categoryId: r[2],
        category: cat ? cat.name : '', locality: r[3], phone: '98100000' + (10 + i),
        rate: r[4], rateUnit: r[5], rating: r[6], jobsDone: r[7], experienceYears: r[8],
        available: r[9], verified: r[10], verificationStatus: r[10] ? 'approved' : 'pending',
        status: 'active', languages: ['हिंदी', 'भोजपुरी'], createdAt: daysAgo(20 - i),
      };
    });
    var customers = [
      ['अमित वर्मा', 'Civil Lines', 4.9, 11], ['प्रिया सिंह', 'Civil Lines', 5.0, 7],
      ['रोहित मिश्रा', 'Katra', 4.7, 5], ['नेहा गुप्ता', 'George Town', 4.8, 9],
      ['सौरभ त्रिपाठी', 'Naini', 4.6, 3], ['अंजली श्रीवास्तव', 'Kareli', 4.9, 6],
    ].map(function (r, i) {
      return { id: 'customer-' + (i + 1), role: 'customer', name: r[0], locality: r[1], phone: '97200000' + (10 + i), rating: r[2], bookingsCount: r[3], status: 'active', createdAt: daysAgo(18 - i * 2) };
    });
    var jobs = [
      ['job-1', 'Boundary wall banwani hai', 'cat-construction', 'Raj Mistri', 0, 'Naini', 1650, 'payment_settled', 1],
      ['job-2', 'AC service karwani hai', 'cat-appliance', 'AC Technician', 1, 'Civil Lines', 499, 'quotes', 0],
      ['job-3', 'Bathroom leakage repair', 'cat-plumbing', 'Plumber', 2, 'Katra', 650, 'in_progress', 0],
      ['job-4', 'Ghar ki rangai — 2 kamre', 'cat-finishing', 'Painter', 3, 'George Town', 6000, 'confirmed', 1],
      ['job-5', 'Daily labour chahiye (4 log)', 'cat-construction', 'Helper / Labour', 4, 'Jhunsi', 2200, 'posted', 0],
      ['job-6', 'Inverter wiring check', 'cat-electrical', 'Electrician', 5, 'Kareli', 700, 'completed', 2],
      ['job-7', 'Kitchen deep cleaning', 'cat-other', 'Cleaner', 1, 'Civil Lines', 900, 'payment_settled', 3],
      ['job-8', 'Tile fitting — bathroom', 'cat-construction', 'Raj Mistri', 0, 'Phaphamau', 3200, 'payment_settled', 4],
    ].map(function (r) {
      var cat = categories.filter(function (c) { return c.id === r[2]; })[0];
      return {
        id: r[0], title: r[1], categoryId: r[2], category: cat ? cat.name : '', skill: r[3],
        customerId: customers[r[4]].id, customerName: customers[r[4]].name, locality: r[5],
        budget: r[6], jobType: 'daily', urgent: r[0] === 'job-3', status: r[7], createdAt: daysAgo(r[8]),
        description: r[1] + ' — ' + r[5] + ', Prayagraj.',
      };
    });
    var flow = ['posted', 'quotes', 'selected', 'confirmed', 'in_progress', 'completed', 'rated', 'payment_settled'];
    var bookings = [
      ['booking-1', 0, 0, 1650, 'payment_settled', 1], ['booking-2', 2, 5, 650, 'in_progress', 0],
      ['booking-3', 3, 6, 6000, 'confirmed', 1], ['booking-4', 5, 4, 700, 'completed', 2],
      ['booking-5', 6, 8, 900, 'payment_settled', 3], ['booking-6', 7, 1, 3200, 'payment_settled', 4],
    ].map(function (r) {
      var job = jobs[r[1]], w = workers[r[2]];
      return {
        id: r[0], jobId: job.id, title: job.title, customerId: job.customerId, customerName: job.customerName,
        workerId: w.id, workerName: w.name, skill: w.skill, locality: job.locality, amount: r[3],
        status: r[4], paymentStatus: r[4] === 'payment_settled' ? 'settled' : 'pending',
        rating: r[4] === 'payment_settled' ? 5 : null, createdAt: daysAgo(r[5]),
        history: flow.slice(0, flow.indexOf(r[4]) + 1).map(function (s) { return { status: s, at: daysAgo(r[5]) }; }),
      };
    });
    var payments = bookings.filter(function (b) { return b.status === 'payment_settled' || b.status === 'completed'; })
      .map(function (b, i) {
        var commission = Math.round(b.amount * 0.1);
        return {
          id: 'payment-' + (i + 1), bookingId: b.id, jobTitle: b.title, workerId: b.workerId, workerName: b.workerName,
          customerName: b.customerName, locality: b.locality, amount: b.amount, commissionPercent: 10,
          commission: commission, workerPayout: b.amount - commission, mode: i % 2 ? 'UPI' : 'Cash',
          status: b.status === 'payment_settled' ? 'settled' : 'pending', createdAt: b.createdAt,
        };
      });
    var disputes = [
      { id: 'dispute-1', code: 'D-104', bookingId: 'booking-1', issue: 'Payment nahi mila', detail: 'Worker ka kehna hai cash payment nahi mila.', raisedBy: 'राम कुमार', against: 'अमित वर्मा', amount: 1650, status: 'open', priority: 'urgent', resolutionNote: '', createdAt: daysAgo(0) },
      { id: 'dispute-2', code: 'D-103', bookingId: 'booking-3', issue: 'Kaam adhoora chhoda', detail: 'Rangai ka ek kamra adhoora reh gaya.', raisedBy: 'नेहा गुप्ता', against: 'संजय पाल', amount: 6000, status: 'open', priority: 'normal', resolutionNote: '', createdAt: daysAgo(1) },
      { id: 'dispute-3', code: 'D-101', bookingId: 'booking-6', issue: 'Worker time par nahi aaya', detail: 'Refund de diya gaya.', raisedBy: 'अमित वर्मा', against: 'शिव शंकर', amount: 3200, status: 'resolved', priority: 'normal', resolutionNote: 'Poora refund UPI se diya.', createdAt: daysAgo(4) },
    ];
    var verifications = workers.filter(function (w) { return !w.verified; }).map(function (w, i) {
      return {
        id: 'verification-' + (i + 1), workerId: w.id, workerName: w.name, skill: w.skill, locality: w.locality,
        experienceYears: w.experienceYears, documents: i === 1 ? ['Aadhaar', 'Licence'] : ['Aadhaar', 'Photo'],
        documentNote: 'Document check pending', status: 'pending', submittedAt: daysAgo(i), note: '',
      };
    });
    var notifications = [
      { id: 'notification-1', title: 'Worker onboarding camp', message: 'Katra, Ravivaar 11 baje — free registration camp.', audience: 'workers', channel: 'Push + SMS', createdAt: daysAgo(2) },
      { id: 'notification-2', title: 'Launch offer', message: 'Pehli booking par platform fee FREE.', audience: 'all', channel: 'Push', createdAt: daysAgo(5) },
    ];
    return {
      categories: categories, areas: areas, workers: workers, customers: customers, jobs: jobs,
      bookings: bookings, payments: payments, disputes: disputes, verifications: verifications,
      notifications: notifications,
    };
  }

  /* stats/analytics dono mode mein data se compute (backend ho to wahi values aati hain) */
  function computeStats(d) {
    var settled = d.payments.filter(function (p) { return p.status === 'settled'; });
    return {
      totalUsers: d.workers.length + d.customers.length,
      totalWorkers: d.workers.length,
      activeWorkers: d.workers.filter(function (w) { return w.available && w.status === 'active'; }).length,
      verifiedWorkers: d.workers.filter(function (w) { return w.verified; }).length,
      totalCustomers: d.customers.length,
      jobsPosted: d.jobs.length,
      jobsCompleted: d.bookings.filter(function (b) { return ['completed', 'rated', 'payment_settled'].indexOf(b.status) >= 0; }).length,
      activeJobs: d.jobs.filter(function (j) { return ['posted', 'quotes', 'selected', 'confirmed', 'in_progress'].indexOf(j.status) >= 0; }).length,
      totalBookings: d.bookings.length,
      bookingValue: d.bookings.filter(function (b) { return b.status !== 'cancelled'; }).reduce(function (s, b) { return s + b.amount; }, 0),
      revenue: settled.reduce(function (s, p) { return s + p.commission; }, 0),
      commissionPercent: 10,
      pendingSettlements: d.payments.filter(function (p) { return p.status === 'pending'; }).reduce(function (s, p) { return s + p.amount; }, 0),
      openDisputes: d.disputes.filter(function (x) { return x.status === 'open'; }).length,
      pendingVerifications: d.verifications.filter(function (v) { return v.status === 'pending'; }).length,
    };
  }
  function computeAnalytics(d) {
    var labels = ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
    var last7Days = [];
    for (var i = 6; i >= 0; i--) {
      var dt = new Date(); dt.setDate(dt.getDate() - i);
      var key = dt.toISOString().slice(0, 10);
      var bs = d.bookings.filter(function (b) { return String(b.createdAt).slice(0, 10) === key; });
      last7Days.push({
        date: key, label: labels[dt.getDay()], bookings: bs.length,
        jobs: d.jobs.filter(function (j) { return String(j.createdAt).slice(0, 10) === key; }).length,
        value: bs.reduce(function (s, b) { return s + b.amount; }, 0),
      });
    }
    var localityWise = d.areas.map(function (a) {
      return {
        locality: a.name,
        jobs: d.jobs.filter(function (j) { return j.locality === a.name; }).length,
        bookings: d.bookings.filter(function (b) { return b.locality === a.name; }).length,
        workers: d.workers.filter(function (w) { return w.locality === a.name; }).length,
        value: d.bookings.filter(function (b) { return b.locality === a.name && b.status !== 'cancelled'; })
          .reduce(function (s, b) { return s + b.amount; }, 0),
      };
    }).sort(function (x, y) { return y.jobs - x.jobs; });
    var categoryDemand = d.categories.map(function (c) {
      return {
        categoryId: c.id, category: c.name,
        jobs: d.jobs.filter(function (j) { return j.categoryId === c.id; }).length,
        workers: d.workers.filter(function (w) { return w.categoryId === c.id; }).length,
      };
    }).sort(function (x, y) { return y.jobs - x.jobs; });
    var filled = d.jobs.filter(function (j) { return ['posted', 'cancelled'].indexOf(j.status) < 0; }).length;
    var repeat = d.customers.filter(function (c) { return (c.bookingsCount || 0) > 1; }).length;
    return {
      last7Days: last7Days, localityWise: localityWise, categoryDemand: categoryDemand,
      fillRate: d.jobs.length ? Math.round(filled / d.jobs.length * 100) : 0,
      repeatCustomers: d.customers.length ? Math.round(repeat / d.customers.length * 100) : 0,
    };
  }

  /* ---------------- data load ---------------- */
  function loadData() {
    state.loading = true;
    return api('/health', { timeout: 2500 }).then(function () {
      return Promise.all([
        api('/admin/users'), api('/admin/jobs'), api('/admin/verifications'),
        api('/admin/disputes'), api('/admin/payments'), api('/admin/categories'),
        api('/admin/areas'), api('/admin/notifications'),
      ]).then(function (r) {
        state.connected = true;
        state.data = {
          workers: r[0].workers, customers: r[0].customers,
          jobs: r[1].jobs, bookings: r[1].bookings,
          verifications: r[2], disputes: r[3],
          payments: r[4].payments, categories: r[5], areas: r[6], notifications: r[7],
        };
      });
    }).catch(function () {
      state.connected = false;
      if (!state.data) state.data = demoData(); // demo actions ka local state bacha rahe
    }).then(function () {
      state.loading = false;
      render();
    });
  }
  function refresh(silent) {
    if (!state.connected) { render(); return Promise.resolve(); }
    return loadData().then(function () { if (!silent) toast('Live data refresh ho gaya'); });
  }

  /* ---------------- modal ---------------- */
  function openModal(html, wide) {
    document.getElementById('modal-root').innerHTML =
      '<div class="modal-back" onclick="if(event.target===this)App.closeModal()">' +
      '<div class="modal' + (wide ? ' wide' : '') + '">' + html + '</div></div>';
  }
  function closeModal() { document.getElementById('modal-root').innerHTML = ''; }
  function modalHead(title, sub) {
    return '<div class="modal-head"><div class="grow"><h2>' + esc(title) + '</h2>' +
      (sub ? '<div class="msub">' + esc(sub) + '</div>' : '') + '</div>' +
      '<button class="xbtn" onclick="App.closeModal()" aria-label="Band karein">✕</button></div>';
  }

  /* ---------------- views ---------------- */
  var NAV = [
    ['dashboard', 'Dashboard', '▦'], ['verification', 'Verification', '🛡'],
    ['directory', 'Workers / Customers', '👥'], ['jobs', 'Jobs & Bookings', '💼'],
    ['disputes', 'Disputes', '⚠'], ['payments', 'Payments', '💳'],
    ['settings', 'Categories & Analytics', '⚙'],
  ];
  var VIEW_TITLES = {
    dashboard: ['Dashboard', 'Prayagraj operations overview'],
    verification: ['Worker Verification', 'KYC review, skill verification, approve / reject'],
    directory: ['Worker / Customer Directory', 'Search, filter, history, suspend / reactivate'],
    jobs: ['Jobs & Bookings', 'Har job aur booking ka poora status'],
    disputes: ['Disputes & Support', 'Complaints, evidence, resolution'],
    payments: ['Payments & Commission', 'Ledger, refunds, payouts'],
    settings: ['Categories, Areas, Notifications & Analytics', 'Rates, service areas, campaigns aur reports'],
  };

  function render() {
    var app = document.getElementById('app');
    if (!state.loggedIn) { app.innerHTML = loginView(); return; }
    if (state.loading || !state.data) {
      app.innerHTML = '<div class="empty" style="padding:90px 20px">KaamSetu Admin load ho raha hai…</div>';
      return;
    }
    var d = state.data, stats = computeStats(d);
    var badges = { verification: stats.pendingVerifications, disputes: stats.openDisputes };
    var nav = NAV.map(function (n) {
      return '<button class="sitem' + (state.view === n[0] ? ' on' : '') + '" onclick="App.go(\'' + n[0] + '\')">' +
        '<span>' + n[2] + '</span><span>' + n[1] + '</span>' +
        (badges[n[0]] ? '<span class="bdg">' + badges[n[0]] + '</span>' : '') + '</button>';
    }).join('');
    var title = VIEW_TITLES[state.view];
    var today = new Date().toLocaleDateString('hi-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    app.innerHTML =
      '<div class="layout"><aside class="sidebar">' +
        '<div class="logo"><img class="logomark" src="logo.png" alt="KaamSetu logo"><div><div class="logoname">Kaam<span>Setu</span></div>' +
        '<div class="logosub">PRAYAGRAJ</div></div></div>' +
        '<div class="side-label">OPERATIONS</div><nav class="side-nav">' + nav + '</nav>' +
        '<div class="side-foot"><div class="admin-chip"><div class="avatar">A</div>' +
        '<div><div style="font-size:13px;font-weight:800;color:#fff">Ops Admin</div>' +
        '<div style="font-size:11px;color:#A8ABEB">Super Admin</div></div></div>' +
        '<button class="sitem" onclick="App.logout()"><span>⎋</span><span>Logout</span></button></div>' +
      '</aside><main class="main">' +
        '<div class="topbar"><div><h1>' + esc(title[0]) + '</h1><div class="tsub">' + esc(today) + ' • ' + esc(title[1]) + '</div></div>' +
        '<div class="spacer"></div>' +
        '<span class="conn-pill ' + (state.connected ? 'on' : 'off') + '"><span class="conn-dot"></span>' +
          (state.connected ? 'Connected — Live data (port 4100)' : 'Demo mode') + '</span>' +
        '<button class="btn ghost small" onclick="App.refresh()">↻ Refresh</button></div>' +
        (state.connected ? '' :
          '<div class="demo-banner">⚠ Demo data — backend connect nahi hai. Live data ke liye backend chalao: ' +
          '<code>cd backend</code> phir <code>npm start</code> (port 4100), phir Refresh dabao. ' +
          'Demo mode mein bhi Approve / Resolve jaise actions yahin kaam karenge.</div>') +
        viewHtml() +
      '</main></div>';
  }

  function viewHtml() {
    switch (state.view) {
      case 'verification': return verificationView();
      case 'directory': return directoryView();
      case 'jobs': return jobsView();
      case 'disputes': return disputesView();
      case 'payments': return paymentsView();
      case 'settings': return settingsView();
      default: return dashboardView();
    }
  }

  function loginView() {
    return '<div class="login-wrap">' +
      '<div class="login-left"><div class="logo"><img class="logomark" src="logo.png" alt="KaamSetu logo"><div>' +
      '<div class="logoname">Kaam<span>Setu</span></div><div class="logosub">PRAYAGRAJ</div></div></div>' +
      '<div class="login-tag">काम मिलेगा,<br><span>रोज़गार बढ़ेगा।</span></div>' +
      '<div class="login-sub">KaamSetu Operations Panel — Prayagraj ke workers, customers, bookings aur payments ek hi jagah se manage karein.</div>' +
      '<div class="login-stats"><div><b>8</b><span>Service localities</span></div>' +
      '<div><b>6</b><span>Work categories</span></div><div><b>Real-time</b><span>Jobs, quotes, chat</span></div></div>' +
      '<div class="login-areas">Civil Lines • Naini • Jhunsi • Katra • George Town • Kareli • Dhoomanganj • Phaphamau</div></div>' +
      '<div class="login-right"><form class="login-card" onsubmit="return App.login(event)">' +
      '<div class="logo"><img class="logomark" src="logo.png" alt="KaamSetu logo"><div><div class="logoname" style="font-size:20px">Kaam<span>Setu</span></div>' +
      '<div class="logosub">ADMIN PANEL</div></div></div>' +
      '<h2 style="font-size:21px;font-weight:900;color:var(--indigo);margin-top:22px">Admin Login</h2>' +
      '<div style="font-size:13px;color:var(--muted);margin-top:4px">Sirf KaamSetu team ke liye. Role-based access.</div>' +
      '<div class="field"><label>Email</label><input id="login-email" type="email" placeholder="admin@kaamsetu.in" autocomplete="username"></div>' +
      '<div class="field"><label>Password</label><input id="login-pass" type="password" placeholder="••••••••" autocomplete="current-password"></div>' +
      '<div id="login-error"></div>' +
      '<button class="btn block" type="submit">Login करें →</button>' +
      '<div class="demo-hint"><b>Demo login:</b> admin@kaamsetu.in / admin123</div>' +
      '<div class="note" style="text-align:center">Har action audit log mein record hota hai. Launch par 2-step verification lagega.</div>' +
      '</form></div></div>';
  }

  function statCard(label, value, delta, cls) {
    return '<div class="stat"><div class="slab">' + esc(label) + '</div><div class="sval">' + esc(value) + '</div>' +
      '<div class="sdelta ' + (cls || '') + '">' + esc(delta) + '</div></div>';
  }

  function dashboardView() {
    var d = state.data, s = computeStats(d), a = computeAnalytics(d);
    var maxB = Math.max.apply(null, a.last7Days.map(function (x) { return x.bookings; }).concat([1]));
    var chart = a.last7Days.map(function (x, i) {
      var h = Math.max(6, Math.round(x.bookings / maxB * 118));
      return '<div class="col"><div class="cval">' + x.bookings + '</div>' +
        '<div class="bar' + (i === 6 ? ' today' : '') + '" style="height:' + h + 'px" title="' + esc(x.date) + ': ' + x.bookings + ' bookings, ' + inr(x.value) + '"></div>' +
        '<div class="clab">' + esc(x.label) + '</div></div>';
    }).join('');
    var maxJ = Math.max.apply(null, a.localityWise.map(function (x) { return x.jobs; }).concat([1]));
    var locBars = a.localityWise.map(function (x) {
      return '<div class="hbar-row"><div class="hname">' + esc(x.locality) + '</div>' +
        '<div class="hbar-track"><div class="hbar-fill" style="width:' + Math.round(x.jobs / maxJ * 100) + '%"></div></div>' +
        '<div class="hval">' + x.jobs + ' jobs</div></div>';
    }).join('');
    var recent = d.bookings.slice(0, 6).map(function (b) {
      return '<tr><td><b>' + esc(b.title) + '</b><div class="sub">' + esc(b.id) + '</div></td>' +
        '<td>' + esc(b.workerName || '—') + '</td><td>' + esc(b.locality) + '</td>' +
        '<td><b>' + inr(b.amount) + '</b></td><td>' + statusChip(b.status) + '</td></tr>';
    }).join('');
    return '<div class="statgrid">' +
      statCard('Total Users', s.totalUsers, s.totalWorkers + ' workers • ' + s.totalCustomers + ' customers') +
      statCard('Active Workers', s.activeWorkers, s.verifiedWorkers + ' verified / ' + s.totalWorkers + ' total', 'up') +
      statCard('Jobs Posted', s.jobsPosted, s.activeJobs + ' abhi active hain') +
      statCard('Jobs Completed', s.jobsCompleted, s.totalBookings + ' total bookings', 'up') +
      statCard('Booking Value', inr(s.bookingValue), 'Cancelled chhod kar') +
      statCard('Revenue (Commission ' + s.commissionPercent + '%)', inr(s.revenue), 'Pending settlement: ' + inr(s.pendingSettlements)) +
      statCard('Open Disputes', s.openDisputes, s.openDisputes ? 'Jaldi resolve karein' : 'Sab clear hai', s.openDisputes ? 'warn' : 'up') +
      statCard('Pending Verification', s.pendingVerifications, 'KYC queue mein', s.pendingVerifications ? 'warn' : 'up') +
      '</div>' +
      '<div class="grid2"><div class="panel"><h3>Bookings — Pichhle 7 din</h3>' +
      '<div class="psub">Roz ki bookings (aaj amber rang mein)</div><div class="chart">' + chart + '</div></div>' +
      '<div class="panel"><h3>Locality-wise Jobs</h3><div class="psub">Kahan sabse zyada demand hai</div>' + locBars +
      (a.localityWise[0] ? '<div class="note">Sabse zyada demand: <b>' + esc(a.localityWise[0].locality) + '</b> (' + a.localityWise[0].jobs + ' jobs, ' + a.localityWise[0].workers + ' workers)</div>' : '') +
      '</div></div>' +
      '<div class="panel"><h3>Live Activity — Recent Bookings</h3><div class="psub">Sabse nayi bookings pehle</div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Kaam</th><th>Worker</th><th>Area</th><th>Amount</th><th>Status</th></tr></thead>' +
      '<tbody>' + (recent || '<tr><td colspan="5"><div class="empty">Abhi koi booking nahi hai.</div></td></tr>') + '</tbody></table></div></div>';
  }

  function verificationView() {
    var d = state.data, s = computeStats(d), f = state.filters.verFilter;
    var list = d.verifications.filter(function (v) { return f === 'all' || v.status === f; });
    var rows = list.map(function (v) {
      var actions = v.status === 'pending'
        ? '<div class="row-actions"><button class="btn green small" onclick="App.verifyAction(\'' + v.id + '\',\'approve\')">✓ Approve</button>' +
          '<button class="btn red small" onclick="App.verifyAction(\'' + v.id + '\',\'reject\')">Reject</button></div>'
        : statusChip(v.status);
      return '<tr><td><b>' + esc(v.workerName) + '</b><div class="sub">' + esc(v.skill) + ' • ' + esc(v.locality) + '</div></td>' +
        '<td>' + (v.documents || []).map(function (doc) { return '<span class="chip">' + esc(doc) + '</span>'; }).join(' ') +
        '<div class="sub">' + esc(v.documentNote || '') + '</div></td>' +
        '<td>' + esc(v.experienceYears) + ' saal exp<div class="sub">' + fmtDate(v.submittedAt) + '</div></td>' +
        '<td>' + statusChip(v.status) + '</td><td>' + actions + '</td></tr>';
    }).join('');
    return '<div class="statgrid">' +
      statCard('Review Pending', s.pendingVerifications, 'KYC queue') +
      statCard('Verified Workers', s.verifiedWorkers, 'Total ' + s.totalWorkers + ' mein se') +
      statCard('Approved (queue se)', d.verifications.filter(function (v) { return v.status === 'approved'; }).length, 'Is panel se approve hue') +
      '</div>' +
      '<div class="panel"><h3>Verification Queue</h3><div class="psub">Documents check karke Approve / Reject karein</div>' +
      '<div class="tabs">' + [['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['all', 'सभी']].map(function (t) {
        return '<button class="tab' + (f === t[0] ? ' on' : '') + '" onclick="App.setFilter(\'verFilter\',\'' + t[0] + '\')">' + t[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Worker</th><th>Documents</th><th>Experience</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="5"><div class="empty">Is filter mein koi record nahi hai. 🎉</div></td></tr>') +
      '</tbody></table></div>' +
      '<div class="note">⚠ Electrical / AC jaise risk-sensitive kaam ke liye licence ya experience proof zaroori hai. ID number kabhi public nahi hota.</div></div>';
  }

  function directoryView() {
    var d = state.data, f = state.filters;
    var isWorkers = state.dirTab === 'workers';
    var localities = d.areas.map(function (a) { return a.name; });
    var skills = [];
    d.workers.forEach(function (w) { if (skills.indexOf(w.skill) < 0) skills.push(w.skill); });
    function match(u) {
      if (f.dirSearch && (u.name + ' ' + (u.skill || '') + ' ' + u.locality + ' ' + u.phone).toLowerCase().indexOf(f.dirSearch.toLowerCase()) < 0) return false;
      if (f.dirLocality && u.locality !== f.dirLocality) return false;
      if (isWorkers && f.dirSkill && u.skill !== f.dirSkill) return false;
      if (f.dirStatus === 'verified' && !u.verified) return false;
      if (f.dirStatus === 'pending' && u.verificationStatus !== 'pending') return false;
      if (f.dirStatus === 'suspended' && u.status !== 'suspended') return false;
      if (f.dirStatus === 'available' && !u.available) return false;
      return true;
    }
    var list = (isWorkers ? d.workers : d.customers).filter(match);
    var rows = list.map(function (u) {
      var statusHtml = u.status === 'suspended' ? '<span class="chip red">Suspended</span>'
        : isWorkers
          ? (u.verified ? '<span class="chip green">✓ Verified</span>' : '<span class="chip orange">Verification pending</span>') +
            ' ' + (u.available ? '<span class="chip green">Available</span>' : '<span class="chip">Busy / Off</span>')
          : '<span class="chip green">Active</span>';
      var meta = isWorkers
        ? '★ ' + (u.rating || '—') + ' • ' + (u.jobsDone || 0) + ' kaam • ' + inr(u.rate) + '/' + esc(u.rateUnit)
        : '★ ' + (u.rating || '—') + ' • ' + (u.bookingsCount || 0) + ' bookings';
      return '<tr><td><b>' + esc(u.name) + '</b><div class="sub">' + (isWorkers ? esc(u.skill) + ' • ' : 'Customer • ') + esc(u.phone) + '</div></td>' +
        '<td>' + esc(u.locality) + '</td><td>' + meta + '</td><td>' + statusHtml + '</td>' +
        '<td><div class="row-actions"><button class="btn ghost small" onclick="App.userDetail(\'' + u.id + '\')">Profile</button>' +
        '<button class="btn ' + (u.status === 'suspended' ? 'green' : 'red') + ' small" onclick="App.toggleSuspend(\'' + u.id + '\')">' +
        (u.status === 'suspended' ? 'Reactivate' : 'Suspend') + '</button></div></td></tr>';
    }).join('');
    function opts(values, current, allLabel) {
      return '<option value="">' + allLabel + '</option>' + values.map(function (v) {
        return '<option value="' + esc(v) + '"' + (v === current ? ' selected' : '') + '>' + esc(v) + '</option>';
      }).join('');
    }
    return '<div class="panel" style="margin-top:0"><h3>Directory</h3><div class="psub">Naam, mobile ya locality se search karein</div>' +
      '<div class="tabs">' +
      '<button class="tab' + (isWorkers ? ' on' : '') + '" onclick="App.dirTab(\'workers\')">Workers (' + d.workers.length + ')</button>' +
      '<button class="tab' + (!isWorkers ? ' on' : '') + '" onclick="App.dirTab(\'customers\')">Customers (' + d.customers.length + ')</button></div>' +
      '<div class="toolbar"><input id="dir-search" class="search" placeholder="Search karein…" value="' + esc(f.dirSearch) + '" oninput="App.searchInput(\'dirSearch\',this)">' +
      '<select onchange="App.setFilter(\'dirLocality\',this.value)">' + opts(localities, f.dirLocality, 'Sabhi locality') + '</select>' +
      (isWorkers ? '<select onchange="App.setFilter(\'dirSkill\',this.value)">' + opts(skills, f.dirSkill, 'Sabhi skill') + '</select>' : '') +
      '<select onchange="App.setFilter(\'dirStatus\',this.value)">' +
      '<option value="">Sabhi status</option>' +
      (isWorkers
        ? '<option value="verified"' + (f.dirStatus === 'verified' ? ' selected' : '') + '>Verified</option>' +
          '<option value="pending"' + (f.dirStatus === 'pending' ? ' selected' : '') + '>Verification pending</option>' +
          '<option value="available"' + (f.dirStatus === 'available' ? ' selected' : '') + '>Available</option>'
        : '') +
      '<option value="suspended"' + (f.dirStatus === 'suspended' ? ' selected' : '') + '>Suspended</option></select></div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>User</th><th>Locality</th><th>Rating / Kaam</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="5"><div class="empty">Koi user nahi mila. Filter badal kar dekhein.</div></td></tr>') +
      '</tbody></table></div></div>';
  }

  function jobsView() {
    var d = state.data, f = state.filters;
    var statuses = ['posted', 'quotes', 'selected', 'confirmed', 'in_progress', 'completed', 'rated', 'payment_settled', 'cancelled'];
    var list = d.bookings.filter(function (b) {
      if (f.jobStatus && b.status !== f.jobStatus) return false;
      if (f.jobLocality && b.locality !== f.jobLocality) return false;
      if (f.jobSearch && (b.title + ' ' + b.workerName + ' ' + b.customerName).toLowerCase().indexOf(f.jobSearch.toLowerCase()) < 0) return false;
      return true;
    });
    var openJobs = d.jobs.filter(function (j) { return ['posted', 'quotes'].indexOf(j.status) >= 0; });
    var rows = list.map(function (b) {
      return '<tr><td><b>' + esc(b.title) + '</b><div class="sub">' + esc(b.id) + ' • ' + fmtDate(b.createdAt) + '</div></td>' +
        '<td>' + esc(b.workerName || '—') + '</td><td>' + esc(b.customerName) + '</td><td>' + esc(b.locality) + '</td>' +
        '<td><b>' + inr(b.amount) + '</b></td><td>' + statusChip(b.status) + '</td>' +
        '<td><button class="btn ghost small" onclick="App.bookingDetail(\'' + b.id + '\')">Detail</button></td></tr>';
    }).join('');
    var openRows = openJobs.map(function (j) {
      return '<tr><td><b>' + esc(j.title) + '</b>' + (j.urgent ? ' <span class="chip amber">Urgent</span>' : '') +
        '<div class="sub">' + esc(j.skill) + ' • ' + fmtDate(j.createdAt) + '</div></td>' +
        '<td>' + esc(j.customerName) + '</td><td>' + esc(j.locality) + '</td><td><b>' + inr(j.budget) + '</b></td>' +
        '<td>' + statusChip(j.status) + '</td></tr>';
    }).join('');
    return '<div class="panel" style="margin-top:0"><h3>Bookings</h3><div class="psub">Status ya locality se filter karein, Detail mein poori timeline dikhegi</div>' +
      '<div class="toolbar"><input id="job-search" class="search" placeholder="Kaam / worker / customer search…" value="' + esc(f.jobSearch) + '" oninput="App.searchInput(\'jobSearch\',this)">' +
      '<select onchange="App.setFilter(\'jobStatus\',this.value)"><option value="">Sabhi status</option>' +
      statuses.map(function (s) { return '<option value="' + s + '"' + (f.jobStatus === s ? ' selected' : '') + '>' + STATUS_LABEL[s] + '</option>'; }).join('') + '</select>' +
      '<select onchange="App.setFilter(\'jobLocality\',this.value)"><option value="">Sabhi locality</option>' +
      d.areas.map(function (a) { return '<option value="' + esc(a.name) + '"' + (f.jobLocality === a.name ? ' selected' : '') + '>' + esc(a.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Kaam</th><th>Worker</th><th>Customer</th><th>Area</th><th>Amount</th><th>Status</th><th></th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="7"><div class="empty">Is filter mein koi booking nahi hai.</div></td></tr>') +
      '</tbody></table></div></div>' +
      '<div class="panel"><h3>Open Jobs — Worker ka intezaar</h3><div class="psub">Posted / quotes wale jobs jinpar abhi booking confirm nahi hui</div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Kaam</th><th>Customer</th><th>Area</th><th>Budget</th><th>Status</th></tr></thead><tbody>' +
      (openRows || '<tr><td colspan="5"><div class="empty">Koi open job nahi hai.</div></td></tr>') +
      '</tbody></table></div></div>';
  }

  function disputesView() {
    var d = state.data, f = state.filters.disputeFilter;
    var open = d.disputes.filter(function (x) { return x.status === 'open'; }).length;
    var resolved = d.disputes.filter(function (x) { return x.status === 'resolved'; }).length;
    var list = d.disputes.filter(function (x) { return f === 'all' || x.status === f; });
    var rows = list.map(function (x) {
      return '<tr><td><b>#' + esc(x.code || x.id) + '</b><div class="sub">' + fmtDate(x.createdAt) + '</div></td>' +
        '<td><b>' + esc(x.issue) + '</b>' + (x.priority === 'urgent' ? ' <span class="chip amber">Urgent</span>' : '') +
        '<div class="sub">' + esc(x.detail || '') + '</div>' +
        (x.resolutionNote ? '<div class="sub">Resolution: ' + esc(x.resolutionNote) + '</div>' : '') + '</td>' +
        '<td>' + esc(x.raisedBy) + ' ↔ ' + esc(x.against) + '</td><td><b>' + inr(x.amount) + '</b></td>' +
        '<td>' + statusChip(x.status) + '</td>' +
        '<td>' + (x.status === 'open'
          ? '<button class="btn small" onclick="App.resolveDispute(\'' + x.id + '\')">Resolve</button>'
          : '<span class="chip green">✓ Done</span>') + '</td></tr>';
    }).join('');
    return '<div class="statgrid">' +
      statCard('Open Disputes', open, open ? '24 ghante ke andar resolve karein' : 'Sab clear hai', open ? 'warn' : 'up') +
      statCard('Resolved', resolved, 'Ab tak kul') +
      statCard('Dispute Amount (open)', inr(d.disputes.filter(function (x) { return x.status === 'open'; }).reduce(function (s, x) { return s + x.amount; }, 0)), 'Open cases ka kul amount') +
      '</div>' +
      '<div class="panel"><h3>Disputes & Support Tickets</h3><div class="psub">Resolve karte samay note likhein — dono paksh ko dikhega</div>' +
      '<div class="tabs">' + [['all', 'सभी'], ['open', 'Open'], ['resolved', 'Resolved']].map(function (t) {
        return '<button class="tab' + (f === t[0] ? ' on' : '') + '" onclick="App.setFilter(\'disputeFilter\',\'' + t[0] + '\')">' + t[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>ID</th><th>Issue</th><th>Dono Paksh</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="6"><div class="empty">Is filter mein koi dispute nahi hai.</div></td></tr>') +
      '</tbody></table></div>' +
      '<div class="note">Har dispute mein booking, chat aur payment ki poori timeline ek saath dekhi ja sakti hai.</div></div>';
  }

  function paymentsView() {
    var d = state.data, s = computeStats(d);
    var totalAmount = d.payments.reduce(function (sum, p) { return sum + p.amount; }, 0);
    var cashCount = d.payments.filter(function (p) { return p.mode === 'Cash'; }).length;
    var cashPct = d.payments.length ? Math.round(cashCount / d.payments.length * 100) : 0;
    var rows = d.payments.map(function (p) {
      return '<tr><td><b>' + esc(p.jobTitle || p.bookingId) + '</b><div class="sub">' + esc(p.bookingId) + ' • ' + fmtDate(p.createdAt) + '</div></td>' +
        '<td>' + esc(p.workerName) + '<div class="sub">' + esc(p.locality || '') + '</div></td>' +
        '<td><span class="chip">' + esc(p.mode) + '</span></td>' +
        '<td><b>' + inr(p.amount) + '</b></td>' +
        '<td>' + inr(p.commission) + ' <span class="sub">(' + p.commissionPercent + '%)</span></td>' +
        '<td>' + inr(p.workerPayout) + '</td><td>' + statusChip(p.status) + '</td></tr>';
    }).join('');
    return '<div class="statgrid">' +
      statCard('Total Booking Value (ledger)', inr(totalAmount), d.payments.length + ' payments') +
      statCard('Commission Revenue (' + s.commissionPercent + '%)', inr(s.revenue), 'Settled payments par', 'up') +
      statCard('Cash Payments', cashPct + '%', 'UPI ' + (100 - cashPct) + '% — pilot phase') +
      statCard('Pending Settlements', inr(s.pendingSettlements), 'Confirm hona baaki', s.pendingSettlements ? 'warn' : 'up') +
      '</div>' +
      '<div class="panel"><div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><div style="flex:1">' +
      '<h3>Payments & Commission Ledger</h3><div class="psub" style="margin-bottom:0">Commission ' + s.commissionPercent + '% • Worker payout = Amount − Commission</div></div>' +
      '<button class="btn blue small" onclick="App.exportCsv()">⬇ CSV Export</button></div>' +
      '<div class="tbl-wrap" style="margin-top:14px"><table class="tbl"><thead><tr><th>Booking</th><th>Worker</th><th>Mode</th><th>Amount</th><th>Commission</th><th>Worker Payout</th><th>Status</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="7"><div class="empty">Abhi koi payment nahi hai.</div></td></tr>') +
      '</tbody></table></div>' +
      '<div class="note">Pilot mein Cash/UPI declaration se kaam chalega. Payment gateway aur auto-payout launch par add hoga.</div></div>';
  }

  function settingsView() {
    var d = state.data, a = computeAnalytics(d);
    var maxCat = Math.max.apply(null, a.categoryDemand.map(function (x) { return x.jobs; }).concat([1]));
    var catRows = d.categories.map(function (c) {
      var demand = a.categoryDemand.filter(function (x) { return x.categoryId === c.id; })[0] || { jobs: 0, workers: 0 };
      return '<tr><td><b>' + esc(c.name) + '</b><div class="sub">' + esc(c.hindiName || '') + ' • ' + demand.jobs + ' jobs • ' + demand.workers + ' workers</div></td>' +
        '<td>' + esc(c.rateLabel || (inr(c.rateMin) + '–' + inr(c.rateMax) + '/' + c.rateUnit)) + '</td>' +
        '<td>' + (c.active === false ? '<span class="chip red">Band</span>' : '<span class="chip green">Active</span>') + '</td>' +
        '<td><button class="btn ghost small" onclick="App.editCategory(\'' + c.id + '\')">Edit</button></td></tr>';
    }).join('');
    var areaRows = d.areas.map(function (area) {
      var info = a.localityWise.filter(function (x) { return x.locality === area.name; })[0] || { jobs: 0, workers: 0 };
      return '<div class="area-row"><div class="aname">' + esc(area.name) +
        '<div class="asub">' + info.jobs + ' jobs • ' + info.workers + ' workers</div></div>' +
        '<span class="chip ' + (area.active ? 'green' : 'red') + '">' + (area.active ? 'Service ON' : 'Service OFF') + '</span>' +
        '<button class="toggle' + (area.active ? ' on' : '') + '" aria-label="' + esc(area.name) + ' toggle" onclick="App.toggleArea(\'' + area.id + '\')"></button></div>';
    }).join('');
    var catBars = a.categoryDemand.map(function (x) {
      return '<div class="hbar-row"><div class="hname">' + esc(x.category) + '</div>' +
        '<div class="hbar-track"><div class="hbar-fill" style="width:' + Math.round(x.jobs / maxCat * 100) + '%"></div></div>' +
        '<div class="hval">' + x.jobs + ' jobs</div></div>';
    }).join('');
    var notifRows = d.notifications.map(function (n) {
      return '<div class="area-row"><div class="aname">📣 ' + esc(n.title) +
        '<div class="asub">' + esc(n.message) + '</div></div>' +
        '<span class="chip blue">' + esc(n.audience) + '</span>' +
        '<span class="sub" style="color:var(--muted);font-size:11.5px">' + fmtDate(n.createdAt) + '</span></div>';
    }).join('');
    return '<div class="statgrid">' +
      statCard('Job Fill Rate', a.fillRate + '%', 'Posted jobs mein se worker mila', 'up') +
      statCard('Repeat Customers', a.repeatCustomers + '%', 'Ek se zyada booking wale') +
      statCard('Categories', d.categories.length, 'Active service categories') +
      statCard('Service Areas ON', d.areas.filter(function (x) { return x.active; }).length + ' / ' + d.areas.length, 'Prayagraj localities') +
      '</div>' +
      '<div class="grid2eq"><div class="panel"><div style="display:flex;align-items:center;gap:12px"><div style="flex:1">' +
      '<h3>Categories & Suggested Rates</h3><div class="psub" style="margin-bottom:0">Rate band app mein customer ko dikhta hai</div></div>' +
      '<button class="btn small" onclick="App.editCategory(null)">+ Category Add</button></div>' +
      '<div class="tbl-wrap" style="margin-top:12px"><table class="tbl" style="min-width:0"><thead><tr><th>Category</th><th>Rate Band</th><th>Status</th><th></th></tr></thead><tbody>' +
      catRows + '</tbody></table></div></div>' +
      '<div class="panel"><h3>Service Areas (Prayagraj)</h3><div class="psub">Worker supply ke hisaab se area on/off karein</div>' +
      areaRows +
      '<form onsubmit="return App.addArea(event)" style="display:flex;gap:9px;margin-top:14px">' +
      '<input id="new-area" placeholder="Naya area, jaise: Teliyarganj" style="flex:1;border:1.5px solid #D9DCF2;border-radius:11px;padding:10px 13px;outline:none">' +
      '<button class="btn ghost small" type="submit">+ Area Add</button></form></div></div>' +
      '<div class="grid2eq"><div class="panel"><h3>Announcement Bhejein</h3><div class="psub">Workers / customers ko notification jayega</div>' +
      '<form onsubmit="return App.sendNotification(event)">' +
      '<div class="field" style="margin-top:0"><label>Title</label><input id="notif-title" placeholder="Jaise: Worker onboarding camp" required></div>' +
      '<div class="field"><label>Message</label><textarea id="notif-msg" rows="3" placeholder="Poora message likhein…" required></textarea></div>' +
      '<div class="field"><label>Kisko bhejein?</label><select id="notif-audience">' +
      '<option value="all">Sabhi (Workers + Customers)</option><option value="workers">Sirf Workers</option>' +
      '<option value="customers">Sirf Customers</option></select></div>' +
      '<button class="btn block" type="submit" style="margin-top:16px">📣 Announcement Bhejein</button></form>' +
      '<h3 style="margin-top:22px">Bheje Gaye Announcements</h3>' + (notifRows || '<div class="empty">Abhi koi announcement nahi bheja.</div>') +
      '</div>' +
      '<div class="panel"><h3>Analytics — Category Demand</h3><div class="psub">Kis kaam ki sabse zyada demand hai</div>' + catBars +
      '<div class="kv" style="margin-top:12px"><span>Job fill rate</span><b>' + a.fillRate + '%</b></div>' +
      '<div class="kv"><span>Repeat customers</span><b>' + a.repeatCustomers + '%</b></div>' +
      '<div class="kv"><span>Total bookings</span><b>' + d.bookings.length + '</b></div>' +
      '<div class="kv"><span>Booking value</span><b>' + inr(computeStats(d).bookingValue) + '</b></div>' +
      '</div></div>';
  }

  /* ---------------- actions ---------------- */
  var App = {
    closeModal: closeModal,
    go: function (view) { state.view = view; render(); window.scrollTo(0, 0); },
    refresh: function () { loadData(); },
    login: function (ev) {
      ev.preventDefault();
      var email = document.getElementById('login-email').value.trim().toLowerCase();
      var pass = document.getElementById('login-pass').value;
      if (email === ADMIN_EMAIL && pass === ADMIN_PASS) {
        state.loggedIn = true;
        sessionStorage.setItem('ks-admin', '1');
        toast('Namaste! Admin panel mein swagat hai.');
        loadData();
      } else {
        document.getElementById('login-error').innerHTML =
          '<div class="error-box">❌ Galat email ya password hai. Demo login: admin@kaamsetu.in / admin123</div>';
      }
      return false;
    },
    logout: function () {
      state.loggedIn = false;
      sessionStorage.removeItem('ks-admin');
      render();
      toast('Logout ho gaya. Allah hafiz!');
    },
    setFilter: function (key, value) { state.filters[key] = value; render(); },
    searchInput: function (key, el) {
      state.filters[key] = el.value;
      var id = el.id, pos = el.selectionStart;
      render();
      var again = document.getElementById(id);
      if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (e) { /* ignore */ } }
    },
    dirTab: function (tab) { state.dirTab = tab; state.filters.dirStatus = ''; render(); },

    verifyAction: function (id, action) {
      var d = state.data;
      var v = d.verifications.filter(function (x) { return x.id === id; })[0];
      if (!v) return;
      function applyLocal() {
        v.status = action === 'approve' ? 'approved' : 'rejected';
        var w = d.workers.filter(function (x) { return x.id === v.workerId; })[0];
        if (w) { w.verified = action === 'approve'; w.verificationStatus = v.status; }
        render();
        toast(action === 'approve'
          ? '✓ ' + v.workerName + ' approve ho gaye — ab Verified badge dikhega.'
          : v.workerName + ' ki verification reject ho gayi.');
      }
      if (state.connected) {
        api('/admin/verifications/' + id + '/' + action, { method: 'POST', body: {} })
          .then(function () { return loadData(); })
          .then(function () { toast(action === 'approve' ? '✓ ' + v.workerName + ' approve ho gaye.' : v.workerName + ' reject ho gaye.'); })
          .catch(function (e) { toast('Error: ' + e.message, true); });
      } else applyLocal();
    },

    userDetail: function (id) {
      var d = state.data;
      var u = d.workers.concat(d.customers).filter(function (x) { return x.id === id; })[0];
      if (!u) return;
      var isWorker = u.role === 'worker';
      var myBookings = d.bookings.filter(function (b) { return isWorker ? b.workerId === id : b.customerId === id; });
      var bookingRows = myBookings.map(function (b) {
        return '<div class="kv"><span>' + esc(b.title) + ' (' + esc(b.locality) + ')</span><b>' + inr(b.amount) + ' • ' + esc(STATUS_LABEL[b.status] || b.status) + '</b></div>';
      }).join('') || '<div class="empty">Abhi koi booking nahi hai.</div>';
      openModal(modalHead(u.name, (isWorker ? u.skill + ' • ' : 'Customer • ') + u.locality + ', Prayagraj') +
        '<div style="margin-top:14px">' +
        '<div class="kv"><span>Mobile</span><b>' + esc(u.phone) + '</b></div>' +
        '<div class="kv"><span>Rating</span><b>★ ' + (u.rating || '—') + '</b></div>' +
        (isWorker
          ? '<div class="kv"><span>Rate</span><b>' + inr(u.rate) + ' / ' + esc(u.rateUnit) + '</b></div>' +
            '<div class="kv"><span>Experience</span><b>' + u.experienceYears + ' saal</b></div>' +
            '<div class="kv"><span>Kaam poore kiye</span><b>' + (u.jobsDone || 0) + '</b></div>' +
            '<div class="kv"><span>Verified</span><b>' + (u.verified ? '✓ Haan' : 'Nahi — pending') + '</b></div>' +
            '<div class="kv"><span>Available</span><b>' + (u.available ? 'Haan, aaj available' : 'Nahi') + '</b></div>' +
            '<div class="kv"><span>Bhasha</span><b>' + esc((u.languages || ['हिंदी']).join(', ')) + '</b></div>'
          : '<div class="kv"><span>Total bookings</span><b>' + (u.bookingsCount || 0) + '</b></div>') +
        '<div class="kv"><span>Account status</span><b>' + (u.status === 'suspended' ? 'Suspended' : 'Active') + '</b></div>' +
        '<div class="kv"><span>Join kiya</span><b>' + fmtDate(u.createdAt) + '</b></div></div>' +
        '<h3 style="font-size:14px;font-weight:900;color:var(--indigo);margin:18px 0 4px">Booking History (' + myBookings.length + ')</h3>' +
        bookingRows +
        '<div class="modal-foot"><button class="btn ghost" onclick="App.closeModal()">Band karein</button></div>');
    },

    toggleSuspend: function (id) {
      var d = state.data;
      var u = d.workers.concat(d.customers).filter(function (x) { return x.id === id; })[0];
      if (!u) return;
      var next = u.status === 'suspended' ? 'active' : 'suspended';
      function applyLocal() {
        u.status = next; render();
        toast(next === 'suspended' ? u.name + ' suspend ho gaye.' : u.name + ' phir se active ho gaye.');
      }
      if (state.connected) {
        api('/admin/users/' + id + '/status', { method: 'PUT', body: { status: next } })
          .then(function () { return loadData(); })
          .then(function () { toast(next === 'suspended' ? u.name + ' suspend ho gaye.' : u.name + ' phir se active ho gaye.'); })
          .catch(function (e) { toast('Error: ' + e.message, true); });
      } else applyLocal();
    },

    bookingDetail: function (id) {
      var b = state.data.bookings.filter(function (x) { return x.id === id; })[0];
      if (!b) return;
      var flow = ['posted', 'quotes', 'selected', 'confirmed', 'in_progress', 'completed', 'rated', 'payment_settled'];
      var currentIdx = flow.indexOf(b.status);
      var timeline;
      if (b.status === 'cancelled') {
        timeline = '<span class="tl-step done">Posted ✓</span><span class="tl-arrow">→</span><span class="tl-step bad">Cancelled ✕</span>';
      } else {
        timeline = flow.map(function (s, i) {
          var cls = i < currentIdx ? 'done' : (i === currentIdx ? 'now' : '');
          var mark = i < currentIdx ? ' ✓' : '';
          return '<span class="tl-step ' + cls + '">' + STATUS_LABEL[s] + mark + '</span>';
        }).join('<span class="tl-arrow">→</span>');
      }
      var history = (b.history || []).map(function (h) {
        return '<div class="kv"><span>' + esc(STATUS_LABEL[h.status] || h.status) + (h.note ? ' — ' + esc(h.note) : '') + '</span><b>' + fmtDate(h.at) + '</b></div>';
      }).join('');
      openModal(modalHead(b.title, 'Booking ' + b.id + ' • ' + b.locality + ', Prayagraj') +
        '<div class="timeline">' + timeline + '</div>' +
        '<div class="kv"><span>Worker</span><b>' + esc(b.workerName || '—') + (b.skill ? ' (' + esc(b.skill) + ')' : '') + '</b></div>' +
        '<div class="kv"><span>Customer</span><b>' + esc(b.customerName) + '</b></div>' +
        '<div class="kv"><span>Amount</span><b>' + inr(b.amount) + '</b></div>' +
        '<div class="kv"><span>Payment</span><b>' + esc(b.paymentStatus || 'pending') + '</b></div>' +
        '<div class="kv"><span>Rating</span><b>' + (b.rating ? '★ ' + b.rating : 'Abhi nahi mili') + '</b></div>' +
        '<div class="kv"><span>Booking bani</span><b>' + fmtDate(b.createdAt) + '</b></div>' +
        '<h3 style="font-size:14px;font-weight:900;color:var(--indigo);margin:18px 0 4px">Status History</h3>' +
        (history || '<div class="empty">History nahi hai.</div>') +
        '<div class="note">Chat record, before/after photos aur payment proof is booking ke saath attached rehte hain.</div>' +
        '<div class="modal-foot"><button class="btn ghost" onclick="App.closeModal()">Band karein</button></div>', true);
    },

    resolveDispute: function (id) {
      var x = state.data.disputes.filter(function (d) { return d.id === id; })[0];
      if (!x) return;
      openModal(modalHead('Dispute Resolve — #' + (x.code || x.id), x.issue + ' • ' + x.raisedBy + ' ↔ ' + x.against + ' • ' + inr(x.amount)) +
        '<div class="note" style="margin-top:12px">' + esc(x.detail || '') + '</div>' +
        '<form onsubmit="return App.submitResolve(event,\'' + id + '\')">' +
        '<div class="field"><label>Resolution note (dono paksh ko dikhega)</label>' +
        '<textarea id="resolve-note" rows="3" placeholder="Jaise: Worker ko payment mil gaya, dono paksh raazi hain." required></textarea></div>' +
        '<div class="modal-foot"><button type="button" class="btn ghost" onclick="App.closeModal()">Cancel</button>' +
        '<button type="submit" class="btn">✓ Resolve karein</button></div></form>');
    },
    submitResolve: function (ev, id) {
      ev.preventDefault();
      var note = document.getElementById('resolve-note').value.trim();
      var x = state.data.disputes.filter(function (d) { return d.id === id; })[0];
      function done() {
        closeModal();
        toast('✓ Dispute #' + (x.code || x.id) + ' resolve ho gaya.');
      }
      if (state.connected) {
        api('/admin/disputes/' + id + '/resolve', { method: 'POST', body: { note: note } })
          .then(function () { return loadData(); }).then(done)
          .catch(function (e) { toast('Error: ' + e.message, true); });
      } else {
        x.status = 'resolved'; x.resolutionNote = note; render(); done();
      }
      return false;
    },

    exportCsv: function () {
      var rows = [['Booking ID', 'Kaam', 'Worker', 'Customer', 'Locality', 'Mode', 'Amount (Rs)', 'Commission %', 'Commission (Rs)', 'Worker Payout (Rs)', 'Status', 'Date']];
      state.data.payments.forEach(function (p) {
        rows.push([p.bookingId, p.jobTitle || '', p.workerName, p.customerName || '', p.locality || '', p.mode,
          p.amount, p.commissionPercent, p.commission, p.workerPayout, p.status, String(p.createdAt).slice(0, 10)]);
      });
      var csv = rows.map(function (r) {
        return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(',');
      }).join('\n');
      var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'kaamsetu-payments.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(a.href);
      toast('⬇ CSV download ho gaya — Excel mein khul jayega.');
    },

    editCategory: function (id) {
      var c = id ? state.data.categories.filter(function (x) { return x.id === id; })[0] : null;
      openModal(modalHead(c ? 'Category Edit — ' + c.name : 'Nayi Category Add karein',
        'Rate band customer ko app mein dikhta hai') +
        '<form onsubmit="return App.submitCategory(event,\'' + (id || '') + '\')"><div class="form-grid">' +
        '<div class="field"><label>Category naam (English)</label><input id="cat-name" value="' + esc(c ? c.name : '') + '" placeholder="Jaise: Electrical" required></div>' +
        '<div class="field"><label>Hindi naam</label><input id="cat-hindi" value="' + esc(c ? c.hindiName || '' : '') + '" placeholder="Jaise: बिजली का काम"></div>' +
        '<div class="field"><label>Rate kam se kam (₹)</label><input id="cat-min" type="number" min="0" value="' + (c ? c.rateMin : '') + '" required></div>' +
        '<div class="field"><label>Rate zyada se zyada (₹)</label><input id="cat-max" type="number" min="0" value="' + (c ? c.rateMax : '') + '" required></div>' +
        '<div class="field"><label>Rate unit</label><select id="cat-unit">' +
        ['day', 'visit', 'hour'].map(function (u) {
          return '<option value="' + u + '"' + (c && c.rateUnit === u ? ' selected' : '') + '>' +
            ({ day: 'Per day (din)', visit: 'Per visit', hour: 'Per hour (ghanta)' })[u] + '</option>';
        }).join('') + '</select></div>' +
        '<div class="field"><label>Status</label><select id="cat-active">' +
        '<option value="true"' + (!c || c.active !== false ? ' selected' : '') + '>Active</option>' +
        '<option value="false"' + (c && c.active === false ? ' selected' : '') + '>Band (inactive)</option></select></div>' +
        '</div><div class="modal-foot"><button type="button" class="btn ghost" onclick="App.closeModal()">Cancel</button>' +
        '<button type="submit" class="btn">Save karein</button></div></form>');
    },
    submitCategory: function (ev, id) {
      ev.preventDefault();
      var name = document.getElementById('cat-name').value.trim();
      var rateMin = Number(document.getElementById('cat-min').value);
      var rateMax = Number(document.getElementById('cat-max').value);
      var unit = document.getElementById('cat-unit').value;
      if (rateMax < rateMin) { toast('Rate zyada wala kam wale se chhota nahi ho sakta.', true); return false; }
      var unitLabel = { day: '/day', visit: ' per visit', hour: '/hr' }[unit];
      var payload = {
        name: name, hindiName: document.getElementById('cat-hindi').value.trim(),
        rateMin: rateMin, rateMax: rateMax, rateUnit: unit,
        rateLabel: name + ' ' + inr(rateMin) + '–' + inr(rateMax) + unitLabel,
        active: document.getElementById('cat-active').value === 'true',
      };
      var d = state.data;
      if (id) {
        var existing = d.categories.filter(function (x) { return x.id === id; })[0];
        Object.assign(existing, payload);
      } else {
        payload.id = 'cat-' + Date.now().toString(36);
        payload.skills = [];
        d.categories.push(payload);
      }
      function done() { closeModal(); render(); toast('✓ Category "' + name + '" save ho gayi.'); }
      if (state.connected) {
        api('/admin/categories', { method: 'PUT', body: { categories: d.categories } })
          .then(function () { return loadData(); }).then(done)
          .catch(function (e) { toast('Error: ' + e.message, true); });
      } else done();
      return false;
    },

    toggleArea: function (id) {
      var area = state.data.areas.filter(function (a) { return a.id === id; })[0];
      if (!area) return;
      area.active = !area.active;
      function done() {
        render();
        toast(area.name + ' mein service ' + (area.active ? 'ON ho gayi.' : 'OFF ho gayi.'));
      }
      if (state.connected) {
        api('/admin/areas', { method: 'PUT', body: { id: id, active: area.active } })
          .then(function () { return loadData(); }).then(done)
          .catch(function (e) { area.active = !area.active; toast('Error: ' + e.message, true); });
      } else done();
    },
    addArea: function (ev) {
      ev.preventDefault();
      var input = document.getElementById('new-area');
      var name = input.value.trim();
      if (!name) return false;
      var exists = state.data.areas.some(function (a) { return a.name.toLowerCase() === name.toLowerCase(); });
      if (exists) { toast('Ye area pehle se hai.', true); return false; }
      state.data.areas.push({ id: 'area-' + Date.now().toString(36), name: name, city: 'Prayagraj', active: true });
      function done() { render(); toast('✓ ' + name + ' service area add ho gaya.'); }
      if (state.connected) {
        api('/admin/areas', { method: 'PUT', body: { name: name } })
          .then(function () { return loadData(); }).then(done)
          .catch(function (e) { toast('Error: ' + e.message, true); });
      } else done();
      return false;
    },

    sendNotification: function (ev) {
      ev.preventDefault();
      var title = document.getElementById('notif-title').value.trim();
      var message = document.getElementById('notif-msg').value.trim();
      var audience = document.getElementById('notif-audience').value;
      if (!title || !message) return false;
      var entry = {
        id: 'notification-' + Date.now().toString(36), title: title, message: message,
        audience: audience, channel: 'Push', createdAt: new Date().toISOString(),
      };
      function done() {
        render();
        toast('📣 Announcement bhej diya gaya: "' + title + '"');
      }
      if (state.connected) {
        api('/admin/notifications', { method: 'POST', body: { title: title, message: message, audience: audience } })
          .then(function () { return loadData(); }).then(done)
          .catch(function (e) { toast('Error: ' + e.message, true); });
      } else {
        state.data.notifications.unshift(entry);
        done();
      }
      return false;
    },
  };
  window.App = App;

  render();
  if (state.loggedIn) loadData();
})();
