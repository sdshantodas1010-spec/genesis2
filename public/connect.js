/* GENESIS 22: কমিউনিটি পাতা — অফিশিয়াল Facebook গ্রুপ/পেজ + অ্যাডমিন ইনবক্স ফর্ম */
(function () {
  'use strict';

  var DEFAULT_LINKS = [
    {
      id: 'fb_geb_group',
      section: 'groups',
      title: 'GEB, SUST (Official Group)',
      description: 'সকল ব্যাচের শিক্ষক-শিক্ষার্থী, আলোচনা ও বিভাগীয় আপডেটের অফিসিয়াল ফেসবুক গ্রুপ।',
      url: 'https://www.facebook.com/share/g/14zVSv7qHMq/',
      buttonLabel: 'গ্রুপে যোগ দিন'
    },
    {
      id: 'fb_adv_group',
      section: 'groups',
      title: 'Advanced and Droppers of GEB, SUST',
      description: 'অ্যাডভান্সড ও ড্রপার্স শিক্ষার্থীদের সমন্বিত একাডেমিক ও ব্যাচ সহায়তা গ্রুপ।',
      url: 'https://www.facebook.com/share/g/1KN3o64z6V/',
      buttonLabel: 'গ্রুপে যোগ দিন'
    },
    {
      id: 'fb_geb_page',
      section: 'groups',
      title: 'GEB, SUST (Facebook Page)',
      description: 'ডিপার্টমেন্ট অব জেনেটিক ইঞ্জিনিয়ারিং অ্যান্ড বায়োটেকনোলজি-র অফিসিয়াল ফেসবুক পেজ।',
      url: 'https://www.facebook.com/profile.php?id=61566167251143',
      buttonLabel: 'পেজ ভিজিট করুন'
    },
    {
      id: 'fb_gen22_page',
      section: 'batch_pages',
      title: 'GENESIS 22 · GEB 22nd Batch',
      description: 'আমাদের GEB ২২তম ব্যাচ (SUST ৩৬তম ব্যাচ)-এর অফিসিয়াল ফেসবুক পেজ ও কার্যক্রম।',
      url: 'https://www.facebook.com/profile.php?id=61596481988164',
      buttonLabel: 'ব্যাচ পেজ দেখুন'
    }
  ];

  var FB_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 12.07C22 6.49 17.52 2 12 2S2 6.49 2 12.07c0 5.02 3.66 9.18 8.44 9.93v-7.03H7.9v-2.9h2.54V9.85c0-2.52 1.49-3.91 3.78-3.91 1.1 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.57v1.89h2.78l-.44 2.9h-2.34V22c4.78-.75 8.44-4.91 8.44-9.93z"/></svg>';

  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var toast = function (m) { if (window.__gebToast) window.__gebToast(m); };

  var activeFormTab = 'notes'; // 'notes' | 'lost_found' | 'feedback'
  var busy = false;
  var lastNotice = null; // { ok: boolean, msg: string }
  var sentFeedbackHistory = [];
  var latestD = null;

  function safeFbUrl(u) {
    var s = String(u || '').trim();
    return /^https?:\/\//i.test(s) ? s : '';
  }

  function linkCard(x, isBatch) {
    var href = safeFbUrl(x.url);
    var tag = isBatch ? 'GEB 22nd Batch · Page' : (x.id === 'fb_geb_page' ? 'GEB, SUST · Page' : 'GEB, SUST · Group');
    return '<article class="cn' + (isBatch ? ' is-batch' : '') + '">' +
      '<div class="cn-fb-head">' + FB_ICON + '<span>' + esc(tag) + '</span></div>' +
      '<h3>' + esc(x.title) + '</h3>' +
      '<p>' + esc(x.description) + '</p>' +
      (href
        ? '<a class="btn pri sm" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + esc(x.buttonLabel || 'খুলুন') + ' →</a>'
        : '<span class="btn ghost sm off" aria-disabled="true">শীঘ্রই আসছে</span>') +
      '</article>';
  }

  function readAsBase64(file) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(String(r.result || '')); };
      r.onerror = function () { reject(new Error('ফাইল পড়া যায়নি')); };
      r.readAsDataURL(file);
    });
  }

  function courseDatalistOptions() {
    var out = [];
    var cur = (latestD && Array.isArray(latestD.curriculum)) ? latestD.curriculum : [];
    cur.forEach(function (s) {
      (s.courses || []).forEach(function (c) {
        if (c.code) out.push(c.code + (c.title ? ' · ' + c.title : ''));
      });
    });
    return out.slice(0, 40).map(function (v) { return '<option value="' + esc(v) + '">'; }).join('');
  }

  function renderNotesForm() {
    return '<form id="cmSubNotes" class="cn-form-grid">' +
      '<label class="cn-field"><span>আপনার নাম</span><input class="fld" id="subNotesName" type="text" maxlength="100" placeholder="যেমন: Md. Tariqul Islam"></label>' +
      '<label class="cn-field"><span>রেজিস্ট্রেশন নম্বর</span><input class="fld" id="subNotesReg" type="text" maxlength="24" placeholder="যেমন: 2024532001"></label>' +
      '<label class="cn-field full"><span>কোর্স / বিষয়</span><input class="fld" id="subNotesCourse" type="text" list="cmSubCourses" maxlength="110" placeholder="যেমন: GEB 121 · Molecular Biology"><datalist id="cmSubCourses">' + courseDatalistOptions() + '</datalist></label>' +
      '<label class="cn-field full"><span>নোট, প্রশ্ন বা বিস্তারিত বিবরণ *</span><textarea class="fld" id="subNotesMsg" maxlength="2400" required placeholder="লেকচার নোট, টপিক বা বিগত প্রশ্ন সম্পর্কে লিখুন..."></textarea></label>' +
      '<label class="cn-field full"><span>ফাইল সংযুক্ত করুন (ঐচ্ছিক — PDF, PNG, JPG বা WEBP, সর্বোচ্চ ১৫ MB)</span><input class="fld" id="subNotesFile" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"><span class="cn-hint">জমাকৃত নোট বা প্রশ্ন অ্যাডমিন যাচাই করে লাইব্রেরি বা প্রশ্নব্যাংকে যুক্ত করবেন।</span></label>' +
      '<div class="cn-field full"><button type="submit" class="btn pri"' + (busy ? ' disabled' : '') + '>' + (busy ? 'অ্যাডমিনের কাছে পাঠানো হচ্ছে…' : 'অ্যাডমিনকে নোট / প্রশ্ন জমা দিন') + '</button></div>' +
    '</form>';
  }

  function renderLostFoundForm() {
    return '<form id="cmSubLost" class="cn-form-grid">' +
      '<label class="cn-field"><span>ধরন *</span><select class="fld" id="subLfType"><option value="হারিয়েছে">হারিয়েছে (Lost)</option><option value="পাওয়া গেছে">পাওয়া গেছে (Found)</option></select></label>' +
      '<label class="cn-field"><span>জিনিসের নাম *</span><input class="fld" id="subLfTitle" type="text" maxlength="120" required placeholder="যেমন: ল্যাব কোট / ক্যালকুলেটর / আইডি কার্ড"></label>' +
      '<label class="cn-field"><span>সম্ভাব্য স্থান / রুম</span><input class="fld" id="subLfLoc" type="text" maxlength="120" placeholder="যেমন: Academic Building-B / Lab 201"></label>' +
      '<label class="cn-field"><span>তারিখ ও সময়</span><input class="fld" id="subLfDate" type="text" maxlength="60" placeholder="যেমন: ৩ ডিসেম্বর, দুপুর ১টা"></label>' +
      '<label class="cn-field"><span>আপনার নাম</span><input class="fld" id="subLfName" type="text" maxlength="100" placeholder="আপনার নাম লিখুন"></label>' +
      '<label class="cn-field"><span>যোগাযোগের মোবাইল নম্বর</span><input class="fld" id="subLfMobile" type="tel" maxlength="25" placeholder="01XXXXXXXXX"></label>' +
      '<label class="cn-field full"><span>বিস্তারিত বিবরণ *</span><textarea class="fld" id="subLfMsg" maxlength="2000" required placeholder="জিনিসটির রঙ, চিহ্ন বা কোথায় যোগাযোগ করতে হবে লিখুন..."></textarea></label>' +
      '<label class="cn-field full"><span>ছবি সংযুক্ত করুন (ঐচ্ছিক — PNG / JPG / WEBP, সর্বোচ্চ ১৫ MB)</span><input class="fld" id="subLfFile" type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"></label>' +
      '<div class="cn-field full"><button type="submit" class="btn pri"' + (busy ? ' disabled' : '') + '>' + (busy ? 'পাঠানো হচ্ছে…' : 'অ্যাডমিনকে হারানো-প্রাপ্তি তথ্য পাঠান') + '</button></div>' +
    '</form>';
  }

  function renderFeedbackForm() {
    var bubbles = sentFeedbackHistory.map(function (b) {
      return '<div class="cn-bubble sent">' + esc(b.text) + '<small>পাঠানো হয়েছে · ' + esc(b.time) + '</small></div>';
    }).join('');
    return '<div class="cn-chat-wrap">' +
      '<div class="cn-chat-bar"><div class="cn-chat-who"><span class="cn-chat-dot"></span><div><b>GENESIS 22 Admin Inbox</b><small>মতামত ও পরামর্শ সরাসরি ব্যাচ অ্যাডমিনের কাছে পৌঁছায়</small></div></div></div>' +
      '<div class="cn-chat-thread">' +
        '<div class="cn-bubble admin">আসসালামু আলাইকুম! ওয়েবসাইট, ক্লাস-ল্যাব বা ব্যাচ সংক্রান্ত যেকোনো মতামত, অভিযোগ বা পরামর্শ এখানে লিখুন — অ্যাডমিনরা ইনবক্সে তা সরাসরি দেখতে পাবেন।</div>' +
        bubbles +
      '</div>' +
      '<form id="cmSubFeedback" class="cn-chat-compose">' +
        '<div class="cn-form-grid">' +
          '<label class="cn-field"><span>আপনার নাম (ঐচ্ছিক)</span><input class="fld" id="subFbName" type="text" maxlength="100" placeholder="গোপন রাখতে চাইলে ফাঁকা রাখুন"></label>' +
          '<label class="cn-field"><span>রেজি. নম্বর (ঐচ্ছিক)</span><input class="fld" id="subFbReg" type="text" maxlength="24" placeholder="2024532xxx"></label>' +
        '</div>' +
        '<label class="cn-field full"><span>আপনার মতামত বা বার্তা *</span><textarea class="fld" id="subFbMsg" maxlength="2400" required placeholder="এখানে আপনার মেসেজ লিখুন..."></textarea></label>' +
        '<div class="frow"><button type="submit" class="btn pri"' + (busy ? ' disabled' : '') + '>' + (busy ? 'পাঠানো হচ্ছে…' : 'অ্যাডমিনকে মেসেজ পাঠান →') + '</button></div>' +
      '</form>' +
    '</div>';
  }

  function renderCommunity(D) {
    if (D) latestD = D;
    var m = document.getElementById('commMount');
    if (!m) return;

    var rawList = (latestD && Array.isArray(latestD.communityLinks) && latestD.communityLinks.length)
      ? latestD.communityLinks
      : DEFAULT_LINKS;
    var list = rawList.filter(function (x) {
      return x && x.id !== 'grp_tg' && x.section !== 'forms';
    });
    if (!list.length) list = DEFAULT_LINKS;

    var allGeb = list.filter(function (x) { return x.section === 'groups'; });
    var batchPages = list.filter(function (x) { return x.section === 'batch_pages'; });

    var activePanel = '';
    if (activeFormTab === 'notes') activePanel = renderNotesForm();
    else if (activeFormTab === 'lost_found') activePanel = renderLostFoundForm();
    else activePanel = renderFeedbackForm();

    var alertHtml = lastNotice
      ? '<div class="cn-alert ' + (lastNotice.ok ? 'ok' : 'err') + '" role="status">' + esc(lastNotice.msg) + '</div>'
      : '';

    m.innerHTML =
      '<h3 class="cn-h">GEB, SUST — অফিশিয়াল ফেসবুক গ্রুপ ও পেজ</h3>' +
      '<div class="cn-grid">' + allGeb.map(function (x) { return linkCard(x, false); }).join('') + '</div>' +
      (batchPages.length
        ? '<h3 class="cn-h">GENESIS 22 (GEB 22nd Batch) — ব্যাচ পেজ</h3><div class="cn-grid">' +
          batchPages.map(function (x) { return linkCard(x, true); }).join('') + '</div>'
        : '') +
      '<div class="cn-desk">' +
        '<div class="cn-desk-hd">' +
          '<div><h3>শিক্ষার্থী সহায়তা ও জমা ডেস্ক</h3><p>নোট/প্রশ্ন, হারানো-প্রাপ্তি বা যেকোনো মতামত সরাসরি অ্যাডমিনের ইনবক্সে পাঠান।</p></div>' +
          '<div class="cn-desk-tabs" role="tablist" aria-label="কমিউনিটি ফর্ম">' +
            '<button type="button" role="tab" data-cm-ftab="notes" aria-selected="' + (activeFormTab === 'notes') + '">নোট বা প্রশ্ন জমা</button>' +
            '<button type="button" role="tab" data-cm-ftab="lost_found" aria-selected="' + (activeFormTab === 'lost_found') + '">হারানো-প্রাপ্তি</button>' +
            '<button type="button" role="tab" data-cm-ftab="feedback" aria-selected="' + (activeFormTab === 'feedback') + '">মতামত ও পরামর্শ</button>' +
          '</div>' +
        '</div>' +
        '<div class="cn-desk-body">' + activePanel + alertHtml + '</div>' +
      '</div>';
  }

  async function submitToAdmin(payload) {
    busy = true;
    lastNotice = null;
    renderCommunity(latestD);
    try {
      var res = await fetch('/api/community/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok) throw new Error(data.error || 'জমা পাঠানো যায়নি');
      lastNotice = { ok: true, msg: 'সফলভাবে অ্যাডমিনের ইনবক্সে পাঠানো হয়েছে! ধন্যবাদ।' };
      toast('অ্যাডমিনের কাছে পাঠানো হয়েছে');
      return true;
    } catch (err) {
      lastNotice = { ok: false, msg: err.message || 'পাঠাতে সমস্যা হয়েছে' };
      toast(lastNotice.msg);
      return false;
    } finally {
      busy = false;
      renderCommunity(latestD);
    }
  }

  function bindEvents() {
    var m = document.getElementById('commMount');
    if (!m || m.dataset.bound) return;
    m.dataset.bound = '1';

    m.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-cm-ftab]');
      if (btn && !busy) {
        activeFormTab = btn.dataset.cmFtab;
        lastNotice = null;
        renderCommunity(latestD);
      }
    });

    m.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (busy) return;

      if (e.target.id === 'cmSubNotes') {
        var senderName = document.getElementById('subNotesName').value.trim();
        var regNo = document.getElementById('subNotesReg').value.trim();
        var course = document.getElementById('subNotesCourse').value.trim();
        var message = document.getElementById('subNotesMsg').value.trim();
        var fileInp = document.getElementById('subNotesFile');
        var file = fileInp && fileInp.files && fileInp.files[0];
        if (!message) { toast('বিবরণ বা প্রশ্ন লিখুন'); return; }
        var attachment = null;
        if (file) {
          if (file.size > 15 * 1024 * 1024) {
            lastNotice = { ok: false, msg: 'ফাইলের আকার সর্বোচ্চ ১৫ MB হতে পারবে' };
            renderCommunity(latestD);
            return;
          }
          var b64 = await readAsBase64(file);
          attachment = { filename: file.name, dataBase64: b64 };
        }
        await submitToAdmin({ kind: 'notes', senderName: senderName, regNo: regNo, course: course, message: message, attachment: attachment });
        return;
      }

      if (e.target.id === 'cmSubLost') {
        var lfType = document.getElementById('subLfType').value;
        var itemTitle = document.getElementById('subLfTitle').value.trim();
        var location = document.getElementById('subLfLoc').value.trim();
        var eventDate = document.getElementById('subLfDate').value.trim();
        var lfName = document.getElementById('subLfName').value.trim();
        var mobile = document.getElementById('subLfMobile').value.trim();
        var lfMsg = document.getElementById('subLfMsg').value.trim();
        var lfInp = document.getElementById('subLfFile');
        var lfFile = lfInp && lfInp.files && lfInp.files[0];
        if (!itemTitle || !lfMsg) { toast('জিনিসের নাম ও বিবরণ লিখুন'); return; }
        var lfAttach = null;
        if (lfFile) {
          if (lfFile.size > 15 * 1024 * 1024) {
            lastNotice = { ok: false, msg: 'ছবির আকার সর্বোচ্চ ১৫ MB হতে পারবে' };
            renderCommunity(latestD);
            return;
          }
          var lfB64 = await readAsBase64(lfFile);
          lfAttach = { filename: lfFile.name, dataBase64: lfB64 };
        }
        await submitToAdmin({
          kind: 'lost_found',
          title: '[' + lfType + '] ' + itemTitle,
          location: location,
          eventDate: eventDate,
          senderName: lfName,
          mobile: mobile,
          message: lfMsg,
          attachment: lfAttach
        });
        return;
      }

      if (e.target.id === 'cmSubFeedback') {
        var fbName = document.getElementById('subFbName').value.trim();
        var fbReg = document.getElementById('subFbReg').value.trim();
        var fbMsg = document.getElementById('subFbMsg').value.trim();
        if (!fbMsg) { toast('আপনার মতামত লিখুন'); return; }
        var ok = await submitToAdmin({ kind: 'feedback', senderName: fbName, regNo: fbReg, message: fbMsg });
        if (ok) {
          sentFeedbackHistory.push({
            text: fbMsg,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          });
          renderCommunity(latestD);
        }
      }
    });
  }

  bindEvents();
  renderCommunity(null);
  window.GEBReady = window.GEBReady || [];
  window.GEBReady.push(function (D) {
    bindEvents();
    renderCommunity(D);
  });
})();
