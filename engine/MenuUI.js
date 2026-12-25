/**
 * engine/MenuUI.js
 * Modular Data-Driven Menu Builder & Navigation (v0.7.0)
 *
 * Dynamically builds:
 *  - Step 1: Racing Disciplines (from DISCIPLINES) + separate All-Series Time Trial entry
 *  - Step 2: Series Grid for ANY discipline (from SERIES_CONFIG)
 *  - Step 3: Race Setup (dynamic Tracks, Layouts, Cars/Paints)
 *  - Separate Mode: All-Series Time Trial (pick ANY Series, ANY Car, ANY Track & Layout!)
 *
 * Preserves legacy button IDs (btn-disc-oval, btn-disc-road, btn-series-modern,
 * btn-series-gen5, btn-series-mx5, btn-back-series, btn-back-road) for test compatibility.
 */
const MenuUI = (() => {
  let activeDiscipline = 'oval';

  function renderDisciplines() {
    const grid = document.getElementById('discipline-grid');
    if (!grid) return;
    grid.innerHTML = '';
    for (const d of DISCIPLINES) {
      const btn = document.createElement('button');
      const live = d.status === 'active';
      btn.className = 'series-card ' + (live ? 'featured' : 'locked');
      btn.id = 'btn-disc-' + d.id;
      if (!live) btn.disabled = true;
      btn.innerHTML = `
        <div class="card-top">
          <span class="card-name">${d.name}</span>
          <span class="tag ${live ? 'live' : 'soon'}">${live ? 'Active' : 'Coming Soon'}</span>
        </div>
        <div class="card-desc">${d.desc}</div>`;
      if (live) {
        btn.addEventListener('click', () => openDiscipline(d.id));
      }
      grid.appendChild(btn);
    }
  }

  function openDiscipline(discId) {
    activeDiscipline = discId;
    timeTrialMode = false;
    const disc = DISCIPLINES.find((d) => d.id === discId) || DISCIPLINES[0];
    const lead = document.getElementById('series-screen-lead');
    const grid = document.getElementById('series-card-grid');
    const backBtn = document.getElementById('btn-back-road');
    if (lead) lead.textContent = disc.lead || '';
    if (grid) {
      grid.innerHTML = '';
      // Active series in this discipline
      const list = Object.values(SERIES_CONFIG).filter((s) => (s.discipline || 'oval') === discId);
      for (const s of list) {
        const btn = document.createElement('button');
        btn.className = 'series-card featured';
        btn.id = 'btn-series-' + s.id;
        btn.innerHTML = `
          <div class="card-top">
            <span class="card-name">${s.name || s.shortName}</span>
            <span class="tag live">Active</span>
          </div>
          <div class="card-desc">${s.cardDesc || s.specLine}</div>`;
        btn.addEventListener('click', () => pickSeries(s.id));
        grid.appendChild(btn);
      }
      // Upcoming placeholders
      for (const u of (disc.upcoming || [])) {
        const btn = document.createElement('button');
        btn.className = 'series-card locked';
        btn.disabled = true;
        btn.innerHTML = `
          <div class="card-top">
            <span class="card-name">${u.name}</span>
            <span class="tag soon">Coming Soon</span>
          </div>
          <div class="card-desc">${u.desc}</div>`;
        grid.appendChild(btn);
      }
    }
    if (backBtn) backBtn.onclick = () => showMenuScreen('screen-disciplines', '<b>DISCIPLINES</b>');
    showMenuScreen('screen-series', `DISCIPLINES / <b>${disc.name.toUpperCase()} SERIES</b>`);
  }

  function renderTrackChoices(containerId, onPick) {
    const wrap = document.getElementById(containerId);
    if (!wrap) return;
    wrap.innerHTML = '';
    wrap.className = `seg-grid seg-${Math.min(4, TRACK_CATALOG.length)}`;
    for (const trk of TRACK_CATALOG) {
      const btn = document.createElement('button');
      const active = trk.status === 'active';
      btn.className = 'choice-btn' + (trk.id === selectedTrack ? ' selected' : '') + (!active ? ' maintenance' : '');
      btn.dataset.track = trk.id;
      if (!active) { btn.disabled = true; btn.title = 'Under maintenance for 1:1 remake'; }
      btn.innerHTML = `${trk.name}<small>${trk.subtitle}</small>`;
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        wrap.querySelectorAll('.choice-btn').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        selectedTrack = trk.id;
        onPick(trk);
      });
      wrap.appendChild(btn);
    }
  }

  function syncLayoutButtons(titleId, groupId, trkId) {
    const trk = TRACK_CATALOG.find((t) => t.id === trkId) || TRACK_CATALOG[0];
    const titleEl = document.getElementById(titleId);
    if (titleEl) titleEl.textContent = `${trk.name} Layout`;
    const wrap = document.getElementById(groupId);
    if (!wrap) return;
    wrap.querySelectorAll('.choice-btn').forEach((b) => {
      const info = trk.layouts && trk.layouts[b.dataset.layout];
      if (info) {
        b.style.display = '';
        b.innerHTML = `${info.name}<small>${info.desc}</small>`;
      } else {
        b.style.display = 'none';
      }
      b.classList.toggle('selected', b.dataset.layout === trackLayout);
    });
  }

  // ---- Separate All-Series Time Trial Setup Screen ----
  function openTimeTrial() {
    setJob('driver');   // time trials are always driven by you
    timeTrialMode = true;
    renderTimeTrialSeries();
    renderTrackChoices('tt-track-choices', (trk) => {
      syncLayoutButtons('tt-layout-title', 'tt-layout-choices', trk.id);
      syncTimeTrialUI();
    });
    syncLayoutButtons('tt-layout-title', 'tt-layout-choices', selectedTrack);
    syncTimeTrialCars();
    syncTimeTrialUI();
    showMenuScreen('screen-timetrial', '<b>ALL-SERIES TIME TRIAL</b>');
  }

  function renderTimeTrialSeries() {
    const wrap = document.getElementById('tt-series-choices');
    if (!wrap) return;
    wrap.innerHTML = '';
    const all = Object.values(SERIES_CONFIG);
    for (const s of all) {
      const btn = document.createElement('button');
      btn.className = 'choice-btn' + (s.id === selectedSeries ? ' selected' : '');
      btn.dataset.series = s.id;
      const badge = s.road ? 'Road' : 'Oval';
      btn.innerHTML = `${s.shortName}<small>${badge}</small>`;
      btn.addEventListener('click', () => {
        wrap.querySelectorAll('.choice-btn').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        selectedSeries = s.id;
        syncTimeTrialCars();
        syncTimeTrialUI();
      });
      wrap.appendChild(btn);
    }
  }

  function renderCarChoices(wrapId, titleId, onPick) {
    const ser = getActiveSeries();
    const title = document.getElementById(titleId);
    if (title) title.textContent = ser.carTitle || (ser.oneModel ? 'Paint Scheme' : 'Manufacturer');
    const wrap = document.getElementById(wrapId);
    if (!wrap) return;
    const list = ser.carsList || ['chevy', 'ford', 'toyota', 'dodge'];
    if (!list.includes(selectedCar)) selectedCar = list[0];
    const defaults = { chevy: ['Chevy', 'Camaro'], ford: ['Ford', 'Mustang'], toyota: ['Toyota', 'Camry'], dodge: ['Dodge', 'Charger'] };
    const cols = list.length > 8 ? 5 : list.length > 4 ? 4 : list.length;
    wrap.className = `seg-grid seg-${cols}`;
    wrap.innerHTML = '';
    for (const make of list) {
      const btn = document.createElement('button');
      btn.className = 'choice-btn' + (make === selectedCar ? ' selected' : '');
      btn.dataset.car = make;
      const lbl = (ser.buttons && ser.buttons[make]) || defaults[make] || [make, ''];
      btn.innerHTML = `${lbl[0]}<small>${lbl[1]}</small>`;
      btn.addEventListener('click', () => {
        wrap.querySelectorAll('.choice-btn').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        selectedCar = make;
        onPick(make);
      });
      wrap.appendChild(btn);
    }
  }

  function syncRaceCars() {
    renderCarChoices('car-choices', 'car-title', () => {
      renderPreviewCar();
      syncSeriesUI();
    });
  }

  function syncTimeTrialCars() {
    renderCarChoices('tt-car-choices', 'tt-car-title', () => {
      syncTimeTrialUI();
    });
  }

  function syncTimeTrialUI() {
    const ser = getActiveSeries();
    const sEl = document.getElementById('tt-showcase-series');
    const mEl = document.getElementById('tt-showcase-model');
    const spEl = document.getElementById('tt-showcase-spec');
    const pbEl = document.getElementById('tt-pb-val');
    if (sEl) sEl.textContent = `TIME TRIAL • ${ser.label}`;
    if (mEl) mEl.textContent = (ser.models && ser.models[selectedCar]) || CAR_NAMES[selectedCar];
    if (spEl) spEl.textContent = ser.specLine;
    if (pbEl) {
      const pb = TimeTrial.getBest(selectedSeries, selectedTrack, trackLayout);
      pbEl.textContent = pb ? TimeTrial.formatTime(pb) : 'NO RECORD YET';
    }
    // Render car preview into Time Trial canvas
    const cv = document.getElementById('tt-preview-canvas');
    if (cv && typeof paintMenuCar === 'function') {
      paintMenuCar(cv, selectedCar, 5);
    }
    // Sync camera & lighting highlights
    document.querySelectorAll('#tt-cam-choices .choice-btn').forEach((b) => b.classList.toggle('selected', b.dataset.cam === cameraMode));
    document.querySelectorAll('#tt-tod-choices .choice-btn').forEach((b) => b.classList.toggle('selected', b.dataset.tod === timeOfDay));
  }

  function init() {
    renderDisciplines();
    renderTrackChoices('track-choices', (trk) => {
      syncLayoutButtons('layout-title', 'layout-choices', trk.id);
    });
    syncLayoutButtons('layout-title', 'layout-choices', selectedTrack);

    const ttEntry = document.getElementById('btn-mode-timetrial');
    if (ttEntry) ttEntry.addEventListener('click', openTimeTrial);

    const ttBack = document.getElementById('btn-back-tt');
    if (ttBack) ttBack.addEventListener('click', () => {
      timeTrialMode = false;
      showMenuScreen('screen-disciplines', '<b>DISCIPLINES</b>');
    });

    syncRaceCars();
    bindChoiceGroup('#tt-layout-choices', 'layout', (v) => { trackLayout = v; syncTimeTrialUI(); });
    bindChoiceGroup('#tt-cam-choices', 'cam', (v) => { cameraMode = v; syncCamUI(); syncTimeTrialUI(); });
    bindChoiceGroup('#tt-tod-choices', 'tod', (v) => { timeOfDay = v; syncTodUI(); syncTimeTrialUI(); });

    const ttStart = document.getElementById('tt-start-btn');
    if (ttStart) ttStart.addEventListener('click', () => {
      timeTrialMode = true;
      startRace();
    });
  }

  return {
    init,
    openDiscipline,
    openTimeTrial,
    syncLayoutButtons,
    syncRaceCars,
    syncTimeTrialUI,
    getActiveDiscipline: () => activeDiscipline,
  };
})();
