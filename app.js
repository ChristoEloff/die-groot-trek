// Die Groot Trek — Interactive Itinerary, Budget Calculator & Checklist

(() => {
  // 1. Verified 2026 ZAR Baseline Cost Profiles (per person for 7 days)
  const PROFILES = {
    adult: {
      label: 'Adult',
      // Exact match to 7-day table: Non-wine R1,260 + Wine/Olive tastings R430 = R1,690
      nonWineActivities: 1260,
      wineTastings: 430,
      food: 1640,
      transport: 365,
      funicular: 125
    },
    senior: {
      label: 'SA Senior (60+)',
      // Cableway 130 + Aquarium 210 + Vergelegen 20 + Sub 60 + Cape Point 115 + Penguins 45 + Harold Porter 70 + Boat 155 = 805
      nonWineActivities: 805,
      wineTastings: 430,
      food: 1500,
      transport: 365,
      funicular: 65
    },
    teen: {
      label: 'Teen / Student',
      // Cableway 230 + Aquarium 210 + Vergelegen 20 + Sub 80 + Cape Point 115 + Penguins 45 + Harold Porter 30 + Boat 155 = 885
      nonWineActivities: 885,
      wineTastings: 0,
      food: 1450,
      transport: 365,
      funicular: 65
    },
    child: {
      label: 'Child (4–13)',
      // Cableway 230 + Aquarium 130 + Vergelegen 20 + Sub 40 + Cape Point 57 + Penguins 30 + Harold Porter 30 + Boat 80 = 617
      nonWineActivities: 617,
      wineTastings: 0,
      food: 1050,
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

  // 5. Print / Save PDF button (expands all days before printing)
  const printBtn = document.getElementById('print-btn');
  printBtn.addEventListener('click', () => {
    dayCards.forEach((card) => {
      card.hidden = false;
      card.open = true;
    });
    window.print();
  });

  // 6. Photo Gallery Lightbox (native <dialog closedby="any"> + Safari fallback)
  const lightbox = document.getElementById('photo-lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');

  if (lightbox && lightboxImg && lightboxCaption) {
    document.addEventListener('click', (event) => {
      const trigger = event.target.closest('.gallery-item');
      if (!trigger) return;
      const img = trigger.querySelector('img');
      const caption = trigger.querySelector('.gallery-caption');
      if (!img) return;
      lightboxImg.src = img.src;
      lightboxImg.alt = img.alt;
      lightboxCaption.textContent = caption ? caption.textContent : img.alt;
      lightbox.showModal();
    });

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      lightbox.addEventListener('click', (event) => {
        if (event.target !== lightbox) return;
        const rect = lightbox.getBoundingClientRect();
        const inside =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!inside) lightbox.close();
      });
    }
  }
})();
