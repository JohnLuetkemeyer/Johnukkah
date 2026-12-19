(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  document.documentElement.classList.add('js');

  var io = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
  );

  document.querySelectorAll('[data-enter], .stair').forEach(function (el) {
    io.observe(el);
  });
})();

(function () {
  var form = document.getElementById('rsvp-form');
  var select = document.getElementById('rsvp-day');
  if (!form || !select) return;

  var dayBars = Array.from(document.querySelectorAll('.bar'));
  dayBars.forEach(function (bar) {
    var title = bar.querySelector('.bar-title');
    var date = bar.querySelector('.bar-date');
    if (!title || !date) return;
    var dayName = title.textContent.replace(/^\s*\d+\s*/, '').trim();
    var label = date.textContent.trim() + ' — ' + dayName;
    var option = document.createElement('option');
    option.value = label;
    option.textContent = label;
    select.appendChild(option);

    var button = bar.querySelector('.rsvp-day-btn');
    if (button) {
      button.addEventListener('click', function () {
        select.value = label;
        document.getElementById('rsvp').scrollIntoView({ behavior: 'smooth', block: 'start' });
        window.setTimeout(function () { form.elements.guestName.focus(); }, 450);
      });
    }
  });

  function readableTime(value) {
    if (!value) return 'Not specified';
    var parts = value.split(':');
    var hour = Number(parts[0]);
    var minute = parts[1];
    var suffix = hour >= 12 ? 'p.m.' : 'a.m.';
    hour = hour % 12 || 12;
    return hour + ':' + minute + ' ' + suffix;
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (!form.reportValidity()) return;
    var data = new FormData(form);
    var guest = data.get('guestName').trim();
    var day = data.get('johnukkahDay');
    var note = data.get('note').trim();
    var text = [
      'Johnukkah RSVP',
      'Name: ' + guest,
      'Day: ' + day,
      'Arriving: ' + readableTime(data.get('arrivalTime')),
      'Leaving: ' + readableTime(data.get('departureTime')),
      'Note: ' + (note || 'None')
    ].join('\n');
    var subject = encodeURIComponent('I want to Johnukkah with you!');
    var body = encodeURIComponent(text);
    var recipient = 'luetkemeyer.john@gmail.com';
    window.location.href = 'mailto:' + recipient + '?subject=' + subject + '&body=' + body;
    document.getElementById('rsvp-status').textContent = 'A ready-to-send RSVP email has opened.';
  });
})();

(function () {
  var picker = document.getElementById('date-picker');
  var panels = Array.from(document.querySelectorAll('#calendar-panels > .bar'));
  if (!picker || !panels.length) return;

  var calendarItems = [];
  panels.forEach(function (panel) {
    var dateText = panel.querySelector('.bar-date').textContent.trim();
    var parts = dateText.split('·').map(function (part) { return part.trim(); });
    var weekday = parts[0] || '';
    var monthDay = (parts[1] || '').split(/\s+/);
    calendarItems.push({ type: 'day', weekday: weekday, month: monthDay[0] || 'Dec', number: Number(monthDay[1]), panel: panel });
  });
  calendarItems.push({ type: 'reserved', weekday: 'Thu', month: 'Dec', number: 24 });
  calendarItems.push({ type: 'reserved', weekday: 'Fri', month: 'Dec', number: 25 });
  calendarItems.sort(function (a, b) { return a.number - b.number; });

  var reservedPanel = document.createElement('section');
  reservedPanel.className = 'reserved-panel';
  reservedPanel.hidden = true;
  reservedPanel.setAttribute('role', 'tabpanel');
  reservedPanel.innerHTML = '<p class="reserved-date"></p><h3>Reserved for Jesus</h3><p>Christmas Eve and Christmas Day belong to Jesus. Johnukkah resumes December 26.</p>';
  document.getElementById('calendar-panels').appendChild(reservedPanel);

  function activateItem(index, moveFocus) {
    var buttons = Array.from(picker.querySelectorAll('.date-button'));
    var item = calendarItems[index];
    panels.forEach(function (panel) {
      var active = item.type === 'day' && panel === item.panel;
      panel.classList.toggle('calendar-active', active);
      panel.open = active;
      panel.hidden = !active;
    });
    reservedPanel.hidden = item.type !== 'reserved';
    reservedPanel.classList.toggle('calendar-active', item.type === 'reserved');
    if (item.type === 'reserved') reservedPanel.querySelector('.reserved-date').textContent = item.month + ' ' + item.number + ' · ' + item.weekday;
    buttons.forEach(function (button, buttonIndex) {
      var active = buttonIndex === index;
      button.setAttribute('aria-selected', active ? 'true' : 'false');
      button.tabIndex = active ? 0 : -1;
    });
    if (moveFocus && buttons[index]) buttons[index].focus();
  }

  calendarItems.forEach(function (item, index) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'date-button' + (item.type === 'reserved' ? ' date-reserved' : '');
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-label', item.month + ' ' + item.number + ', ' + item.weekday + (item.type === 'reserved' ? ': Reserved for Jesus' : ''));
    button.innerHTML = '<span class="date-month">' + item.month.toUpperCase() + '</span>' +
      '<span class="date-number">' + item.number + '</span>' +
      '<span class="date-weekday">' + item.weekday + '</span>';
    button.addEventListener('click', function () { activateItem(index, false); });
    button.addEventListener('keydown', function (event) {
      var next = null;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % calendarItems.length;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + calendarItems.length) % calendarItems.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = calendarItems.length - 1;
      if (next !== null) { event.preventDefault(); activateItem(next, true); }
    });
    picker.appendChild(button);
  });
  // Select the current date in Central Time, with endpoints outside the season.
  var dateParts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago', year: 'numeric', month: 'numeric', day: 'numeric'
  }).formatToParts(new Date());
  var today = {};
  dateParts.forEach(function (part) { today[part.type] = Number(part.value); });
  var dayNumber = 18;
  if (today.year > 2026 || (today.year === 2026 && today.month === 12 && today.day > 31)) {
    dayNumber = 31;
  } else if (today.year === 2026 && today.month === 12 && today.day >= 18) {
    dayNumber = today.day;
  }
  var selectedIndex = calendarItems.findIndex(function (item) { return item.number === dayNumber; });
  activateItem(selectedIndex >= 0 ? selectedIndex : 0, false);
})();

(function () {
  var countdown = document.getElementById('johnukkah-countdown');
  if (!countdown) return;

  // Dec. 18, 2026 at midnight Central Standard Time (UTC-6).
  var firstLighting = new Date('2026-12-18T00:00:00-06:00');
  var banner = countdown.closest('.countdown-banner');
  var timer = null;

  function plural(value, word) {
    return value + ' ' + word + (value === 1 ? '' : 's');
  }

  function renderCountdown() {
    var remaining = firstLighting.getTime() - Date.now();

    if (remaining <= 0) {
      countdown.innerHTML = '<strong class="countdown-values">🔥 The Johnukkah candle is lit. Let it glow!</strong>';
      if (banner) banner.classList.add('is-lit');
      if (timer) window.clearInterval(timer);
      return;
    }

    var totalSeconds = Math.floor(remaining / 1000);
    var days = Math.floor(totalSeconds / 86400);
    var hours = Math.floor((totalSeconds % 86400) / 3600);
    var minutes = Math.floor((totalSeconds % 3600) / 60);
    var seconds = totalSeconds % 60;

    countdown.innerHTML =
      '<strong class="countdown-values">' +
      plural(days, 'Day') + ' · ' + plural(hours, 'Hour') + ' · ' + plural(minutes, 'Minute') + ' · ' + plural(seconds, 'Second') +
      '</strong>' +
      '<span class="countdown-message">until the first Johnukkah candle is lit. <strong>Let it glow!</strong></span>';
  }

  renderCountdown();
  timer = window.setInterval(renderCountdown, 1000);
})();


(function () {
  var wrap = document.getElementById('quick-nav');
  var toggle = document.getElementById('quick-nav-toggle');
  var menu = document.getElementById('quick-nav-menu');
  if (!wrap || !toggle || !menu) return;

  function setOpen(open) {
    wrap.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Close Johnukkah shortcuts' : 'Open Johnukkah shortcuts');
    menu.hidden = !open;
  }
  function updateVisibility() {
    wrap.classList.toggle('is-visible', window.scrollY > 180 || wrap.classList.contains('is-open'));
  }
  toggle.addEventListener('click', function () { setOpen(!wrap.classList.contains('is-open')); updateVisibility(); });
  menu.querySelectorAll('a').forEach(function (link) { link.addEventListener('click', function () { setOpen(false); updateVisibility(); }); });
  document.addEventListener('click', function (event) { if (!wrap.contains(event.target)) { setOpen(false); updateVisibility(); } });
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape') { setOpen(false); toggle.focus(); updateVisibility(); } });
  window.addEventListener('scroll', updateVisibility, { passive: true });
  updateVisibility();
})();
