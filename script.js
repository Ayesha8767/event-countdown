// ============================================
// Event Countdown - script.js
// Demonstrates the Date object, Set, and Map,
// plus setInterval(), functions, events, and DOM manipulation.
// ============================================

// --- References to elements we need (never reassigned, so const) ---
const eventNameInput = document.getElementById('eventName');
const eventDateInput = document.getElementById('eventDate');
const addBtn = document.getElementById('addBtn');
const errorMessage = document.getElementById('errorMessage');
const eventList = document.getElementById('eventList');
const currentDateTime = document.getElementById('currentDateTime');
const themeToggle = document.getElementById('themeToggle');

// --- Constant for where events are saved in Local Storage ---
const STORAGE_KEY = 'eventCountdownEvents';

// ============================================
// Core data structures
// ============================================
// A Set holds just the event NAMES, so we can quickly check for duplicates.
let eventNames = new Set();

// A Map holds the full details for each event, keyed by event name:
// eventName -> { name: string, date: string (ISO) }
let eventMap = new Map();

// --- Event listeners ---
addBtn.addEventListener('click', addEvent);
themeToggle.addEventListener('click', toggleTheme);

// Allow pressing "Enter" in the name field to add the event
eventNameInput.addEventListener('keydown', function (event) {
  if (event.key === 'Enter') {
    addEvent();
  }
});

// ============================================
// Adds a new event, validating input and preventing duplicates
// ============================================
function addEvent() {
  let name = eventNameInput.value.trim();
  let dateValue = eventDateInput.value;

  // --- Validation: both fields must be filled ---
  if (name === '' || dateValue === '') {
    showError('Please enter an event name and select a date.');
    return;
  }

  // --- Validation: prevent duplicate event names using the Set ---
  if (eventNames.has(name)) {
    showError('An event with that name already exists.');
    return;
  }

  hideError();

  // The Date object parses the datetime-local value into a real date
  let eventDate = new Date(dateValue);

  // Add the name to the Set (guarantees uniqueness)
  eventNames.add(name);

  // Store the full event details in the Map
  eventMap.set(name, { name: name, date: eventDate.toISOString() });

  // Clear the form
  eventNameInput.value = '';
  eventDateInput.value = '';

  saveEvents();
  renderEvents();
}

// ============================================
// Removes an event from both the Set and the Map
// ============================================
function removeEvent(name) {
  eventNames.delete(name);
  eventMap.delete(name);

  saveEvents();
  renderEvents();
}

// ============================================
// Renders every event card, including its live countdown
// ============================================
function renderEvents() {
  eventList.innerHTML = '';

  if (eventMap.size === 0) {
    let empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'No events yet. Add one above to start the countdown!';
    eventList.appendChild(empty);
    return;
  }

  // Convert the Map's values into an array so we can sort them by date.
  // The soonest upcoming event will be highlighted as "nearest".
  let eventsArray = Array.from(eventMap.values());
  eventsArray.sort(function (a, b) {
    return new Date(a.date) - new Date(b.date);
  });

  // Find the nearest event that hasn't started yet
  let now = new Date();
  let nearestEvent = eventsArray.find(function (evt) {
    return new Date(evt.date) > now;
  });

  eventsArray.forEach(function (evt) {
    let card = buildEventCard(evt, nearestEvent && evt.name === nearestEvent.name);
    eventList.appendChild(card);
  });
}

// ============================================
// Builds a single event card element
// ============================================
function buildEventCard(evt, isNearest) {
  let card = document.createElement('div');
  card.className = 'event-card' + (isNearest ? ' nearest' : '');
  card.id = 'event-' + cssSafeId(evt.name);

  let eventDate = new Date(evt.date);

  // Header with name and optional "Next Up" badge
  let header = document.createElement('div');
  header.className = 'event-header';

  let nameEl = document.createElement('span');
  nameEl.className = 'event-name';
  nameEl.textContent = evt.name;
  header.appendChild(nameEl);

  if (isNearest) {
    let badge = document.createElement('span');
    badge.className = 'nearest-badge';
    badge.textContent = 'Next Up';
    header.appendChild(badge);
  }

  card.appendChild(header);

  // Formatted target date/time
  let dateEl = document.createElement('p');
  dateEl.className = 'event-date';
  dateEl.textContent = eventDate.toLocaleString();
  card.appendChild(dateEl);

  // Countdown grid (days / hours / minutes / seconds) - filled in by updateCountdowns()
  let grid = document.createElement('div');
  grid.className = 'countdown-grid';
  grid.innerHTML = `
    <div class="countdown-box">
      <span class="countdown-number" data-unit="days">0</span>
      <span class="countdown-label">Days</span>
    </div>
    <div class="countdown-box">
      <span class="countdown-number" data-unit="hours">0</span>
      <span class="countdown-label">Hours</span>
    </div>
    <div class="countdown-box">
      <span class="countdown-number" data-unit="minutes">0</span>
      <span class="countdown-label">Minutes</span>
    </div>
    <div class="countdown-box">
      <span class="countdown-number" data-unit="seconds">0</span>
      <span class="countdown-label">Seconds</span>
    </div>
  `;
  card.appendChild(grid);

  // Message shown once the countdown reaches zero (hidden by default)
  let startedMsg = document.createElement('p');
  startedMsg.className = 'event-started hidden';
  startedMsg.textContent = '🎉 The event has started!';
  card.appendChild(startedMsg);

  // Remove button
  let removeBtn = document.createElement('button');
  removeBtn.className = 'remove-btn';
  removeBtn.textContent = 'Remove Event';
  removeBtn.addEventListener('click', function () {
    removeEvent(evt.name);
  });
  card.appendChild(removeBtn);

  return card;
}

// ============================================
// Updates every visible countdown - runs once per second via setInterval
// ============================================
function updateCountdowns() {
  eventMap.forEach(function (evt) {
    let card = document.getElementById('event-' + cssSafeId(evt.name));
    if (!card) return;

    let now = new Date();
    let target = new Date(evt.date);
    let diffMs = target - now;

    let grid = card.querySelector('.countdown-grid');
    let startedMsg = card.querySelector('.event-started');

    if (diffMs <= 0) {
      // The event's time has arrived
      grid.classList.add('hidden');
      startedMsg.classList.remove('hidden');
      return;
    }

    grid.classList.remove('hidden');
    startedMsg.classList.add('hidden');

    // --- Using the Date object's math to break the difference into units ---
    let totalSeconds = Math.floor(diffMs / 1000);
    let days = Math.floor(totalSeconds / (60 * 60 * 24));
    let hours = Math.floor((totalSeconds % (60 * 60 * 24)) / (60 * 60));
    let minutes = Math.floor((totalSeconds % (60 * 60)) / 60);
    let seconds = totalSeconds % 60;

    card.querySelector('[data-unit="days"]').textContent = days;
    card.querySelector('[data-unit="hours"]').textContent = hours;
    card.querySelector('[data-unit="minutes"]').textContent = minutes;
    card.querySelector('[data-unit="seconds"]').textContent = seconds;
  });
}

// ============================================
// Updates the "current date and time" line at the top of the page
// ============================================
function updateCurrentDateTime() {
  let now = new Date();
  currentDateTime.textContent = 'Right now: ' + now.toLocaleString();
}

// Run the countdown + clock updates every second
setInterval(function () {
  updateCountdowns();
  updateCurrentDateTime();
}, 1000);

// ============================================
// Local Storage persistence
// ============================================
function saveEvents() {
  // Map values can't be stored directly, so convert them into a plain array
  let eventsArray = Array.from(eventMap.values());
  localStorage.setItem(STORAGE_KEY, JSON.stringify(eventsArray));
}

function loadEvents() {
  let saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return;

  try {
    let eventsArray = JSON.parse(saved);

    // Rebuild the Set and Map from the saved array
    eventsArray.forEach(function (evt) {
      eventNames.add(evt.name);
      eventMap.set(evt.name, evt);
    });
  } catch (error) {
    console.error('Could not load saved events:', error);
  }
}

// ============================================
// Turns an event name into a safe string to use as an element ID
// ============================================
function cssSafeId(name) {
  return name.replace(/[^a-zA-Z0-9]/g, '-');
}

// ---------- Error message helpers ----------
function showError(text) {
  errorMessage.textContent = text;
  errorMessage.classList.remove('hidden');
}

function hideError() {
  errorMessage.textContent = '';
  errorMessage.classList.add('hidden');
}

// ============================================
// Dark / Light mode toggle
// ============================================
function toggleTheme() {
  document.body.classList.toggle('dark-theme');

  if (document.body.classList.contains('dark-theme')) {
    themeToggle.textContent = '☀️';
  } else {
    themeToggle.textContent = '🌙';
  }
}

// ============================================
// Initial setup on page load
// ============================================
loadEvents();
renderEvents();
updateCountdowns();
updateCurrentDateTime();
