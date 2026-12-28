// Die Groot Trek — Interactive Itinerary, Budget Calculator & Checklist

(() => {
  // 1. Verified 2026 ZAR Baseline Cost Profiles (per person for 7 days)
  const PROFILES = {
    adult: {
      label: 'Adult',
      // Exact match to 7-day table: Non-wine R1,260 + Wine/Olive tastings R430 = R1,690
      nonWineActivities: 1260,
      wineTastings: 430,
      food: 2800,
      transport: 365,
      funicular: 125
    },
    senior: {
      label: 'SA Senior (60+)',
      // Cableway 130 + Aquarium 210 + Vergelegen 20 + Sub 60 + Cape Point 115 + Penguins 45 + Harold Porter 70 + Boat 155 = 805
      nonWineActivities: 805,
      wineTastings: 430,
      food: 2450,
      transport: 365,
      funicular: 65
    },
    teen: {
      label: 'Teen / Student',
      // Cableway 230 + Aquarium 210 + Vergelegen 20 + Sub 80 + Cape Point 115 + Penguins 45 + Harold Porter 30 + Boat 155 = 885
      nonWineActivities: 885,
      wineTastings: 0,
      food: 2450,
      transport: 365,
      funicular: 65
    },
    child: {
      label: 'Child (4–13)',
      // Cableway 230 + Aquarium 130 + Vergelegen 20 + Sub 40 + Cape Point 57 + Penguins 30 + Harold Porter 30 + Boat 80 = 617
      nonWineActivities: 617,
      wineTastings: 0,
      food: 1650,
      transport: 365,
      funicular: 65
    }
  };

  const formatZar = (amount) =>
    'R' + Math.round(amount).toLocaleString('en-ZA');

  // Elements
  const typeSelect = document.getElementById('traveller-type');
  const countRange = document.getElementById('group-count');
  const countLabel = document.getElementById('group-count-label');
  const optInflation = document.getElementById('opt-inflation');
  const optWine = document.getElementById('opt-wine');
  const optFunicular = document.getElementById('opt-funicular');
  const optPocket = document.getElementById('opt-pocket');

  const resKicker = document.getElementById('res-kicker');
  const resGrandTotal = document.getElementById('res-grand-total');
  const resDailyAvg = document.getElementById('res-daily-avg');
  const resActivities = document.getElementById('res-activities');
  const resFood = document.getElementById('res-food');
  const resTransport = document.getElementById('res-transport');
  const resInflation = document.getElementById('res-inflation');
  const resPocket = document.getElementById('res-pocket');

  function updateCalculator() {
    const profileKey = typeSelect.value;
    const profile = PROFILES[profileKey];
    const people = Number(countRange.value);
    countLabel.textContent = String(people);

    // Disable wine toggle for kids/teens
    const canDrink = profile.wineTastings > 0;
    optWine.disabled = !canDrink;
    if (!canDrink) optWine.checked = false;

    const wineCost = canDrink && optWine.checked ? profile.wineTastings : 0;
    const funicularCost = optFunicular.checked ? profile.funicular : 0;
    const activitiesPerPerson = profile.nonWineActivities + wineCost + funicularCost;
    const foodPerPerson = profile.food;
    const transportPerPerson = profile.transport;

    const baseTotalPerPerson = activitiesPerPerson + foodPerPerson + transportPerPerson;
    const inflationPerPerson = optInflation.checked ? baseTotalPerPerson * 0.12 : 0;
    const pocketPerPerson = optPocket.checked ? (profileKey === 'child' ? 450 : 1000) : 0;

    const grandTotal = (baseTotalPerPerson + inflationPerPerson + pocketPerPerson) * people;
    const dailyAvg = grandTotal / 7;

    const pluralLabel = people === 1 ? `1 ${profile.label}` : `${people} × ${profile.label}`;
    resKicker.textContent = `Recommended Total Spending Cash (${pluralLabel})`;
    resGrandTotal.textContent = formatZar(grandTotal);
    resGrandTotal.classList.remove('is-popping');
    void resGrandTotal.offsetWidth;
    resGrandTotal.classList.add('is-popping');
    resDailyAvg.textContent = `Average ~${formatZar(dailyAvg)} / day`;

    resActivities.textContent = formatZar(activitiesPerPerson * people);
    resFood.textContent = formatZar(foodPerPerson * people);
    resTransport.textContent = formatZar(transportPerPerson * people);
    resInflation.textContent = formatZar(inflationPerPerson * people);
    resPocket.textContent = formatZar(pocketPerPerson * people);
  }

  [typeSelect, countRange, optInflation, optWine, optFunicular, optPocket].forEach((el) => {
    el.addEventListener('input', updateCalculator);
    el.addEventListener('change', updateCalculator);
  });
  updateCalculator();

  // 2. Accordion Expand / Collapse All (synced with individual toggles)
  const accordion = document.getElementById('days-accordion');
  const toggleAllBtn = document.getElementById('toggle-all-days');
  const dayCards = Array.from(accordion.querySelectorAll(':scope > details.day-card'));

  function syncToggleAllState() {
    const visibleCards = dayCards.filter((card) => !card.hidden);
    const allOpen = visibleCards.length > 0 && visibleCards.every((card) => card.open);
    toggleAllBtn.setAttribute('aria-expanded', String(allOpen));
  }

  toggleAllBtn.addEventListener('click', () => {
    const expand = toggleAllBtn.getAttribute('aria-expanded') !== 'true';
    dayCards.forEach((card) => {
      if (!card.hidden) card.open = expand;
    });
    syncToggleAllState();
  });

  accordion.addEventListener(
    'toggle',
    (event) => {
      if (event.target.matches('details.day-card')) {
        syncToggleAllState();
      }
    },
    { capture: true }
  );
  syncToggleAllState();

  // 3. Region Filter Chips
  const filterChips = Array.from(document.querySelectorAll('.filter-chip'));
  filterChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const region = chip.dataset.filter;
      filterChips.forEach((btn) => {
        const active = btn === chip;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });

      dayCards.forEach((card) => {
        const match = region === 'all' || card.dataset.region === region;
        card.hidden = !match;
        if (match && region !== 'all') card.open = true;
      });
      syncToggleAllState();
    });
  });

  // 4. Persistent Family Checklist (localStorage)
  const STORAGE_KEY = 'die-groot-trek-checklist-v1';
  const checklistInputs = Array.from(document.querySelectorAll('#trip-checklist input[type="checkbox"]'));
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    checklistInputs.forEach((input) => {
      if (saved[input.dataset.key]) input.checked = true;
      input.addEventListener('change', () => {
        saved[input.dataset.key] = input.checked;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
      });
    });
  } catch {
    // Ignore storage errors in private/restricted browsing contexts
  }

  // 5. Gallery & Admin Elements (Print button removed for cleaner header)

  // 6. Day Gallery Viewer & Admin URL Manager (Cloudflare KV + localStorage fallback)
  const DAY_SHORT_LABELS = {
    day1: 'Day 1',
    day2: 'Day 2',
    day3: 'Day 3',
    day4: 'Day 4',
    day5: 'Day 5',
    day6: 'Day 6',
    day7: 'Day 7'
  };

  const DAY_TITLES = {
    all: 'All Trip Photos — Die Groot Trek',
    day1: "Day 1 — Gordon's Bay & Braai",
    day2: 'Day 2 — Stellenbosch Winelands',
    day3: 'Day 3 — Table Mountain & Waterfront',
    day4: 'Day 4 — Helderberg Estates',
    day5: "Day 5 — Simon's Town & Cape Point",
    day6: 'Day 6 — Kogel Bay & Penguins',
    day7: "Day 7 — Hout Bay & Chapman's Peak"
  };

  const DEFAULT_GALLERIES = {
    day1: [
      { url: 'images/day1-gordonsbay.jpg', caption: "Gordon's Bay & False Bay Views" },
      { url: 'images/day1-braai.jpg', caption: 'Big Family Welcome Braai' }
    ],
    day2: [
      { url: 'images/day2-stellenbosch.jpg', caption: 'Stellenbosch & R44 Winelands' },
      { url: 'images/day2-spier.jpg', caption: 'Spier Wine Farm & Lawns' }
    ],
    day3: [
      { url: 'images/day3-cablecar.jpg', caption: 'Table Mountain Cable Car' },
      { url: 'images/day3-waterfront.jpg', caption: 'V&A Waterfront Harbour' },
      { url: 'images/day3-aquarium.jpg', caption: 'Two Oceans Aquarium' }
    ],
    day4: [
      { url: 'images/day4-vergelegen.jpg', caption: 'Vergelegen Homestead & Gardens' },
      { url: 'images/day4-lourensford.jpg', caption: 'Helderberg Valley & Lourensford' }
    ],
    day5: [
      { url: 'images/day5-submarine.jpg', caption: 'SAS Assegaai Submarine Museum' },
      { url: 'images/day5-capepoint.jpg', caption: 'Cape Point & Old Lighthouse' }
    ],
    day6: [
      { url: 'images/day6-kogelbay.jpg', caption: 'Clarence Drive & Kogel Bay' },
      { url: 'images/day6-penguins.jpg', caption: "Stony Point Penguins (Betty's Bay)" },
      { url: 'images/day6-haroldporter.jpg', caption: 'Harold Porter Botanical Garden' }
    ],
    day7: [
      { url: 'images/day7-seals.jpg', caption: 'Duiker Island Seal Colony' },
      { url: 'images/day7-chappies.jpg', caption: "Chapman's Peak Drive" }
    ]
  };

  const GALLERY_CACHE_KEY = 'die-groot-trek-galleries-v1';
  const ADMIN_AUTH_KEY = 'die-groot-trek-admin-auth';

  let galleries = JSON.parse(JSON.stringify(DEFAULT_GALLERIES));
  let adminAuthHeader = sessionStorage.getItem(ADMIN_AUTH_KEY) || '';
  let activeGalleryDay = 'day1';
  let activePhotoIndex = 0;

  // Light-dismiss Safari fallback for all native <dialog closedby="any">
  function attachLightDismissFallback(dialog) {
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) dialog.close();
    });
  }

  function updateGalleryBadges() {
    document.querySelectorAll('[data-gallery-count]').forEach((el) => {
      const day = el.dataset.galleryCount;
      const count = Array.isArray(galleries[day]) ? galleries[day].length : 0;
      el.textContent = String(count);
    });
  }

  async function loadGalleries() {
    try {
      const local = JSON.parse(localStorage.getItem(GALLERY_CACHE_KEY) || 'null');
      if (local && typeof local === 'object') {
        galleries = { ...JSON.parse(JSON.stringify(DEFAULT_GALLERIES)), ...local };
        updateGalleryBadges();
      }
    } catch {}

    try {
      const res = await fetch('/api/gallery', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data && data.galleries && typeof data.galleries === 'object') {
          galleries = { ...JSON.parse(JSON.stringify(DEFAULT_GALLERIES)), ...data.galleries };
          localStorage.setItem(GALLERY_CACHE_KEY, JSON.stringify(galleries));
          updateGalleryBadges();
        }
      }
    } catch {
      // Offline or opened via file:// — defaults/localStorage already loaded
    }
  }

  // Gallery Modal Viewer
  const galleryModal = document.getElementById('gallery-modal');
  const galleryTitle = document.getElementById('gallery-modal-title');
  const galleryCounter = document.getElementById('gallery-counter');
  const galleryMainImg = document.getElementById('gallery-main-img');
  const galleryMainCaption = document.getElementById('gallery-main-caption');
  const galleryDayTag = document.getElementById('gallery-day-tag');
  const galleryThumbs = document.getElementById('gallery-thumbs');
  const galleryPrev = document.getElementById('gallery-prev');
  const galleryNext = document.getElementById('gallery-next');
  const viewAllGalleryBtn = document.getElementById('view-all-gallery-btn');

  attachLightDismissFallback(galleryModal);

  function getGalleryItems(dayKey) {
    if (dayKey === 'all') {
      const combined = [];
      ['day1', 'day2', 'day3', 'day4', 'day5', 'day6', 'day7'].forEach((d) => {
        (galleries[d] || []).forEach((item) => {
          combined.push({ ...item, dayLabel: DAY_SHORT_LABELS[d] });
        });
      });
      return combined;
    }
    return (galleries[dayKey] || []).map((item) => ({ ...item, dayLabel: '' }));
  }

  function renderGalleryModal() {
    const items = getGalleryItems(activeGalleryDay);
    galleryTitle.textContent = DAY_TITLES[activeGalleryDay] || 'Trip Gallery';

    if (items.length === 0) {
      galleryCounter.textContent = '0 / 0';
      galleryMainImg.src = '';
      galleryMainImg.alt = 'No photos added yet';
      galleryDayTag.hidden = true;
      galleryMainCaption.textContent = 'No photos added yet.';
      galleryPrev.hidden = true;
      galleryNext.hidden = true;
      galleryThumbs.innerHTML = '';
      return;
    }

    if (activePhotoIndex >= items.length) activePhotoIndex = 0;
    if (activePhotoIndex < 0) activePhotoIndex = items.length - 1;

    const current = items[activePhotoIndex];
    galleryCounter.textContent = `${activePhotoIndex + 1} / ${items.length}`;
    galleryMainImg.classList.remove('is-switching');
    void galleryMainImg.offsetWidth;
    galleryMainImg.src = current.url;
    galleryMainImg.alt = current.caption || 'Cape trip photo';
    galleryMainImg.classList.add('is-switching');

    if (current.dayLabel) {
      galleryDayTag.textContent = current.dayLabel;
      galleryDayTag.hidden = false;
    } else {
      galleryDayTag.hidden = true;
    }
    galleryMainCaption.textContent = current.caption || '';

    galleryPrev.hidden = items.length <= 1;
    galleryNext.hidden = items.length <= 1;

    galleryThumbs.innerHTML = '';
    items.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gallery-thumb' + (idx === activePhotoIndex ? ' is-active' : '');
      btn.setAttribute('aria-label', item.caption || `Photo ${idx + 1}`);
      const img = document.createElement('img');
      img.src = item.url;
      img.alt = item.caption || '';
      btn.appendChild(img);
      btn.addEventListener('click', () => {
        activePhotoIndex = idx;
        renderGalleryModal();
      });
      galleryThumbs.appendChild(btn);
    });

    const activeThumb = galleryThumbs.querySelector('.gallery-thumb.is-active');
    if (activeThumb) {
      activeThumb.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    }
  }

  if (viewAllGalleryBtn) {
    viewAllGalleryBtn.addEventListener('click', () => {
      activeGalleryDay = 'all';
      activePhotoIndex = 0;
      renderGalleryModal();
      galleryModal.showModal();
    });
  }

  document.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-gallery-day]');
    if (!btn) return;
    activeGalleryDay = btn.dataset.galleryDay;
    activePhotoIndex = 0;
    renderGalleryModal();
    galleryModal.showModal();
  });

  galleryPrev.addEventListener('click', () => {
    activePhotoIndex -= 1;
    renderGalleryModal();
  });

  galleryNext.addEventListener('click', () => {
    activePhotoIndex += 1;
    renderGalleryModal();
  });

  galleryModal.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      activePhotoIndex -= 1;
      renderGalleryModal();
    } else if (event.key === 'ArrowRight') {
      activePhotoIndex += 1;
      renderGalleryModal();
    }
  });

  // Touch swipe support for mobile gallery viewing
  let touchStartX = 0;
  let touchStartY = 0;
  const galleryStage = galleryModal.querySelector('.gallery-stage');
  if (galleryStage) {
    galleryStage.addEventListener(
      'touchstart',
      (event) => {
        if (event.touches.length !== 1) return;
        touchStartX = event.touches[0].clientX;
        touchStartY = event.touches[0].clientY;
      },
      { passive: true }
    );
    galleryStage.addEventListener(
      'touchend',
      (event) => {
        if (event.changedTouches.length !== 1) return;
        const dx = event.changedTouches[0].clientX - touchStartX;
        const dy = event.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
          activePhotoIndex += dx < 0 ? 1 : -1;
          renderGalleryModal();
        }
      },
      { passive: true }
    );
  }

  // Admin Login & URL Manager Modal (accessed via /admin)
  const adminModal = document.getElementById('admin-modal');
  const adminLoginForm = document.getElementById('admin-login-form');
  const adminUserInput = document.getElementById('admin-username');
  const adminPassInput = document.getElementById('admin-password');
  const adminLoginError = document.getElementById('admin-login-error');
  const adminManager = document.getElementById('admin-manager');
  const adminDaySelect = document.getElementById('admin-day-select');
  const adminPhotoList = document.getElementById('admin-photo-list');
  const newPhotoUrl = document.getElementById('new-photo-url');
  const newPhotoCaption = document.getElementById('new-photo-caption');
  const addPhotoBtn = document.getElementById('add-photo-btn');
  const saveGalleryBtn = document.getElementById('save-gallery-btn');
  const resetGalleryBtn = document.getElementById('reset-gallery-btn');
  const adminLogoutBtn = document.getElementById('admin-logout-btn');
  const adminStatus = document.getElementById('admin-status');

  attachLightDismissFallback(adminModal);

  function syncAdminUI() {
    const loggedIn = Boolean(adminAuthHeader);
    adminLoginForm.hidden = loggedIn;
    adminManager.hidden = !loggedIn;
    if (loggedIn) renderAdminPhotoList();
  }

  function renderAdminPhotoList() {
    const day = adminDaySelect.value;
    const items = galleries[day] || [];
    adminPhotoList.innerHTML = '';

    if (items.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'admin-hint';
      empty.textContent = 'No photos for this day yet. Paste an image URL below to add one.';
      adminPhotoList.appendChild(empty);
      return;
    }

    items.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'admin-photo-row';

      const thumb = document.createElement('img');
      thumb.src = item.url;
      thumb.alt = item.caption || 'Preview';

      const fields = document.createElement('div');
      fields.className = 'admin-photo-fields';

      const urlInput = document.createElement('input');
      urlInput.type = 'url';
      urlInput.value = item.url;
      urlInput.placeholder = 'Image URL (https://...)';
      urlInput.addEventListener('input', () => {
        item.url = urlInput.value.trim();
        thumb.src = item.url;
      });

      const capInput = document.createElement('input');
      capInput.type = 'text';
      capInput.value = item.caption || '';
      capInput.placeholder = 'Caption';
      capInput.addEventListener('input', () => {
        item.caption = capInput.value;
      });

      fields.appendChild(urlInput);
      fields.appendChild(capInput);

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'btn-danger-sm';
      removeBtn.textContent = 'Remove';
      removeBtn.addEventListener('click', () => {
        items.splice(idx, 1);
        updateGalleryBadges();
        renderAdminPhotoList();
        adminStatus.textContent = 'Removed — click "Save & Publish Live" to update the website.';
      });

      row.appendChild(thumb);
      row.appendChild(fields);
      row.appendChild(removeBtn);
      adminPhotoList.appendChild(row);
    });
  }

  adminLoginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    adminLoginError.hidden = true;
    const u = adminUserInput.value.trim();
    const p = adminPassInput.value;
    const header = 'Basic ' + btoa(`${u}:${p}`);

    let ok = false;
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { Authorization: header }
      });
      ok = res.ok;
    } catch {
      // Local file:// fallback
      ok = u === 'christo' && p === 'admin';
    }

    if (!ok) {
      adminLoginError.textContent = 'Incorrect username or password.';
      adminLoginError.hidden = false;
      return;
    }

    adminAuthHeader = header;
    sessionStorage.setItem(ADMIN_AUTH_KEY, header);
    adminPassInput.value = '';
    syncAdminUI();
  });

  adminDaySelect.addEventListener('change', () => {
    adminStatus.textContent = '';
    renderAdminPhotoList();
  });

  addPhotoBtn.addEventListener('click', () => {
    const url = newPhotoUrl.value.trim();
    if (!url) {
      adminStatus.textContent = 'Please paste an image URL first.';
      return;
    }
    const day = adminDaySelect.value;
    if (!Array.isArray(galleries[day])) galleries[day] = [];
    galleries[day].push({
      url,
      caption: newPhotoCaption.value.trim() || 'Cape Trip Photo'
    });
    newPhotoUrl.value = '';
    newPhotoCaption.value = '';
    updateGalleryBadges();
    renderAdminPhotoList();
    adminStatus.textContent = 'Added — click "Save & Publish Live" to update the website.';
  });

  saveGalleryBtn.addEventListener('click', async () => {
    adminStatus.textContent = 'Saving...';
    localStorage.setItem(GALLERY_CACHE_KEY, JSON.stringify(galleries));
    updateGalleryBadges();

    try {
      const res = await fetch('/api/gallery', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: adminAuthHeader
        },
        body: JSON.stringify({ galleries })
      });
      if (res.ok) {
        adminStatus.textContent = 'Saved & published live for the whole family!';
      } else {
        adminStatus.textContent = 'Could not save to server (check login). Saved locally.';
      }
    } catch {
      adminStatus.textContent = 'Saved locally in this browser.';
    }
  });

  resetGalleryBtn.addEventListener('click', () => {
    galleries = JSON.parse(JSON.stringify(DEFAULT_GALLERIES));
    updateGalleryBadges();
    renderAdminPhotoList();
    adminStatus.textContent = 'Defaults restored — click "Save & Publish Live" to publish.';
  });

  adminLogoutBtn.addEventListener('click', () => {
    adminAuthHeader = '';
    sessionStorage.removeItem(ADMIN_AUTH_KEY);
    syncAdminUI();
    adminModal.close();
  });

  syncAdminUI();
  updateGalleryBadges();
  loadGalleries();

  // Open Admin Modal automatically when visiting /admin (or #admin)
  const isAdminRoute =
    window.location.pathname.replace(/\/+$/, '').toLowerCase() === '/admin' ||
    window.location.hash.toLowerCase() === '#admin';
  if (isAdminRoute) {
    adminLoginError.hidden = true;
    adminStatus.textContent = '';
    syncAdminUI();
    adminModal.showModal();
  }

  // 7. Scroll-Reveal Animations & Scroll Progress Fallback
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reducedMotion && 'IntersectionObserver' in window) {
    const revealTargets = document.querySelectorAll(
      '.section-header, .tip-card, .day-card, .calc-shell, .table-wrapper, .checklist-grid li'
    );
    revealTargets.forEach((el, idx) => {
      el.classList.add('reveal');
      el.style.transitionDelay = `${Math.min((idx % 4) * 55, 165)}ms`;
    });

    const io = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );
    revealTargets.forEach((el) => io.observe(el));
  }

  if (!CSS.supports('animation-timeline', 'scroll(root)')) {
    const progressEl = document.querySelector('.scroll-progress');
    if (progressEl) {
      const updateProgress = () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        progressEl.style.setProperty('--scroll-progress', String(ratio));
      };
      window.addEventListener('scroll', updateProgress, { passive: true });
      updateProgress();
    }
  }
})();
