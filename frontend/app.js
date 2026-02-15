const groupNames = [
  'Brunch Squad',
  'Pizza Night Crew',
  'Vacation 2025',
  'Office Lunch Buddies',
  'Game Night',
  'Book Club',
  'Hiking Gang',
  'Coffee Chasers',
  'Sushi Tuesday',
  'Roommate Expenses',
  'Birthday Dinner',
  'Road Trip Fund',
];

function renderGroups() {
  const container = document.getElementById('groups-container');
  container.innerHTML = groupNames
    .map(
      (name) =>
        `<button class="group-btn" type="button">${name}</button>`
    )
    .join('');
}

document.addEventListener('DOMContentLoaded', renderGroups);
