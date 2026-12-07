const booking = document.querySelector('#booking-form');
const calendar = document.querySelector('#calendar-days');
const monthLabel = document.querySelector('#calendar-month');
const monthButtons = [...booking.querySelectorAll('[data-month-step]')];
const slots = document.querySelector('#booking-slots');
const slotHeading = document.querySelector('#slot-heading');
const bookingDetails = document.querySelector('#booking-details');
const bookingFields = [...bookingDetails.querySelectorAll('input')];
const bookingInputs = document.querySelector('#booking-inputs');
const bookingConfirmation = document.querySelector('#booking-confirmation');
const bookingReceipt = document.querySelector('#booking-receipt');
const bookingError = document.querySelector('#booking-error');
const months = new Intl.DateTimeFormat('en-CA', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const dates = new Intl.DateTimeFormat('en-CA', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
const easternDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: 'numeric', day: 'numeric' });
const times = ['10:00 a.m.', '11:30 a.m.', '2:00 p.m.', '3:30 p.m.'];
const todayParts = Object.fromEntries(easternDate.formatToParts(new Date()).map(({ type, value }) => [type, Number(value)]));
const today = Date.UTC(todayParts.year, todayParts.month - 1, todayParts.day);
const firstMonth = Date.UTC(todayParts.year, todayParts.month - 1, 1);
let month = new Date(firstMonth);
let selectedDay;
let selectedTime;

function toggleBookingDetails(show) {
  bookingDetails.hidden = !show;
  bookingFields.forEach((input) => { input.disabled = !show; });
}

function drawCalendar() {
  const year = month.getUTCFullYear();
  const monthIndex = month.getUTCMonth();
  const days = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  monthLabel.textContent = months.format(month);
  monthButtons[0].disabled = month.getTime() <= firstMonth;
  const cells = document.createDocumentFragment();
  for (let index = 0; index < month.getUTCDay(); index++) cells.append(document.createElement('span'));
  for (let day = 1; day <= days; day++) {
    const time = Date.UTC(year, monthIndex, day);
    const weekday = new Date(time).getUTCDay();
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = String(day);
    button.dataset.day = String(time);
    button.disabled = time <= today || weekday === 0 || weekday === 6;
    button.setAttribute('aria-label', dates.format(time));
    button.setAttribute('aria-pressed', String(time === selectedDay));
    if (time === today) button.setAttribute('aria-current', 'date');
    cells.append(button);
  }
  calendar.replaceChildren(cells);
}

function clearTime() {
  selectedDay = undefined;
  selectedTime = undefined;
  slots.replaceChildren();
  toggleBookingDetails(false);
  slotHeading.textContent = 'Choose a weekday to see sample times.';
  bookingError.textContent = '';
}

monthButtons.forEach((button) => button.addEventListener('click', () => {
  month = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + Number(button.dataset.monthStep), 1));
  clearTime();
  drawCalendar();
  if (button.disabled) monthButtons[1].focus();
}));

calendar.addEventListener('click', (event) => {
  const button = event.target.closest('[data-day]');
  if (!button || button.disabled) return;
  selectedDay = Number(button.dataset.day);
  selectedTime = undefined;
  toggleBookingDetails(false);
  bookingError.textContent = '';
  calendar.querySelectorAll('[data-day]').forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
  slotHeading.textContent = `Sample times for ${dates.format(selectedDay)} · Eastern time`;
  const options = times.map((label) => {
    const option = document.createElement('button');
    option.type = 'button';
    option.textContent = label;
    option.setAttribute('aria-pressed', 'false');
    return option;
  });
  slots.replaceChildren(...options);
});

slots.addEventListener('click', (event) => {
  const option = event.target.closest('button');
  if (!option) return;
  selectedTime = option.textContent;
  toggleBookingDetails(true);
  slots.querySelectorAll('button').forEach((button) => button.setAttribute('aria-pressed', String(button === option)));
});

booking.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!selectedDay || !selectedTime) {
    bookingError.textContent = 'Choose a day and time first.';
    return;
  }
  const data = new FormData(booking);
  const name = data.get('name').trim();
  if (!name) {
    bookingError.textContent = 'Enter your name before confirming.';
    booking.elements.name.focus();
    return;
  }
  bookingReceipt.textContent = `${name}, you selected ${dates.format(selectedDay)} at ${selectedTime} Eastern. The preview does not send a calendar invitation.`;
  bookingInputs.hidden = true;
  bookingConfirmation.hidden = false;
  bookingConfirmation.focus();
});

booking.querySelector('[data-reset-booking]').addEventListener('click', () => {
  clearTime();
  drawCalendar();
  bookingConfirmation.hidden = true;
  bookingReceipt.textContent = '';
  bookingInputs.hidden = false;
  calendar.querySelector('button:not(:disabled)')?.focus();
});

toggleBookingDetails(false);
drawCalendar();

const inquiry = document.querySelector('#inquiry-form');
const inquiryInputs = document.querySelector('#inquiry-inputs');
const inquiryConfirmation = document.querySelector('#inquiry-confirmation');
const inquiryReceipt = document.querySelector('#inquiry-receipt');
for (const field of [inquiry.elements.name, inquiry.elements.message]) {
  field.addEventListener('input', () => field.setCustomValidity(''));
}

inquiry.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(inquiry);
  const name = data.get('name').trim();
  const message = data.get('message').trim();
  if (!name || !message) {
    const element = !name ? inquiry.elements.name : inquiry.elements.message;
    element.setCustomValidity(!name ? 'Enter your name.' : 'Add a short description of your project.');
    element.reportValidity();
    return;
  }
  const selected = data.getAll('service');
  const description = selected.length ? ` for ${selected.join(', ')}` : '';
  inquiryReceipt.textContent = `${name}, your inquiry${description} is ready to review. This demo keeps the details on this page.`;
  inquiryInputs.hidden = true;
  inquiryConfirmation.hidden = false;
  inquiryConfirmation.focus();
});

inquiry.querySelector('[data-reset-inquiry]').addEventListener('click', () => {
  inquiryReceipt.textContent = '';
  inquiryConfirmation.hidden = true;
  inquiryInputs.hidden = false;
  inquiry.elements.name.focus();
});

const area = document.querySelector('.area');
const map = document.querySelector('#service-map');
const areaNote = document.querySelector('#area-note');
const areaButtons = [...area.querySelectorAll('[data-city]')];
const cityNotes = { toronto: 'Toronto and the Greater Toronto Area · Eastern time', montreal: 'Montréal and surrounding communities · Eastern time' };
const activeDesktop = matchMedia('(min-width: 761px)');
let mapReady;
let mapVisible = false;
let activeCity;

function prepareMap() {
  if (!mapVisible || !activeDesktop.matches || mapReady) return;
  mapReady = import('./map.js').then(({ mountMap }) => mountMap(map, area)).then((control) => {
    if (activeCity) control?.select(activeCity);
    return control;
  }).catch(() => undefined);
}

new IntersectionObserver(([entry]) => {
  mapVisible = entry.isIntersecting;
  prepareMap();
}, { rootMargin: '280px' }).observe(area);
activeDesktop.addEventListener('change', prepareMap);

areaButtons.forEach((button) => button.addEventListener('click', () => {
  activeCity = button.dataset.city;
  area.dataset.city = activeCity;
  areaButtons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
  areaNote.textContent = cityNotes[activeCity];
  mapReady?.then((control) => control?.select(activeCity));
}));
