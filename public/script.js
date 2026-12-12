const searchScreen = document.getElementById('search-screen');
const confirmScreen = document.getElementById('confirm-screen');
const counterScreen = document.getElementById('counter-screen');

const searchForm = document.getElementById('search-form');
const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');
const searchError = document.getElementById('search-error');

const channelAvatar = document.getElementById('channel-avatar');
const channelName = document.getElementById('channel-name');
const channelHandle = document.getElementById('channel-handle');
const confirmYes = document.getElementById('confirm-yes');
const confirmNo = document.getElementById('confirm-no');

const subsDisplay = document.getElementById('subs-display');
const viewsDisplay = document.getElementById('views-display');
const likesDisplay = document.getElementById('likes-display');
const backBtn = document.getElementById('back-btn');
const swipeContainer = document.getElementById('swipe-container');
const dots = document.querySelectorAll('.dot');
const metricPanels = document.querySelectorAll('.metric-panel');

let currentChannel = null;
let countUpdateInterval = null;
let currentMetricIndex = 1;
let touchStartX = 0;
let touchEndX = 0;

// 5x7 pixel font for digits
const PIXEL_DIGITS = {
  '0': [
    [1,1,1,1],
    [1,0,0,1],
    [1,0,0,1],
    [1,0,0,1],
    [1,0,0,1],
    [1,0,0,1],
    [1,1,1,1]
  ],
  '1': [
    [0,0,1,0],
    [0,1,1,0],
    [0,0,1,0],
    [0,0,1,0],
    [0,0,1,0],
    [0,0,1,0],
    [0,1,1,1]
  ],
  '2': [
    [1,1,1,1],
    [0,0,0,1],
    [0,0,0,1],
    [1,1,1,1],
    [1,0,0,0],
    [1,0,0,0],
    [1,1,1,1]
  ],
  '3': [
    [1,1,1,1],
    [0,0,0,1],
    [0,0,0,1],
    [1,1,1,1],
    [0,0,0,1],
    [0,0,0,1],
    [1,1,1,1]
  ],
  '4': [
    [1,0,0,1],
    [1,0,0,1],
    [1,0,0,1],
    [1,1,1,1],
    [0,0,0,1],
    [0,0,0,1],
    [0,0,0,1]
  ],
  '5': [
    [1,1,1,1],
    [1,0,0,0],
    [1,0,0,0],
    [1,1,1,1],
    [0,0,0,1],
    [0,0,0,1],
    [1,1,1,1]
  ],
  '6': [
    [1,1,1,1],
    [1,0,0,0],
    [1,0,0,0],
    [1,1,1,1],
    [1,0,0,1],
    [1,0,0,1],
    [1,1,1,1]
  ],
  '7': [
    [1,1,1,1],
    [0,0,0,1],
    [0,0,0,1],
    [0,0,1,0],
    [0,0,1,0],
    [0,1,0,0],
    [0,1,0,0]
  ],
  '8': [
    [1,1,1,1],
    [1,0,0,1],
    [1,0,0,1],
    [1,1,1,1],
    [1,0,0,1],
    [1,0,0,1],
    [1,1,1,1]
  ],
  '9': [
    [1,1,1,1],
    [1,0,0,1],
    [1,0,0,1],
    [1,1,1,1],
    [0,0,0,1],
    [0,0,0,1],
    [1,1,1,1]
  ],
  'K': [
    [1,0,0,1],
    [1,0,1,0],
    [1,1,0,0],
    [1,1,0,0],
    [1,0,1,0],
    [1,0,0,1],
    [1,0,0,1]
  ],
  'M': [
    [1,0,0,1],
    [1,1,1,1],
    [1,1,1,1],
    [1,0,0,1],
    [1,0,0,1],
    [1,0,0,1],
    [1,0,0,1]
  ],
  '.': [
    [0,0,0,0],
    [0,0,0,0],
    [0,0,0,0],
    [0,0,0,0],
    [0,0,0,0],
    [0,1,1,0],
    [0,1,1,0]
  ]
};

function createPixelDigit(char, color = 'white') {
  const pattern = PIXEL_DIGITS[char];
  if (!pattern) return '';
  
  const div = document.createElement('div');
  div.className = 'pixel-digit';
  if (color === 'red') div.classList.add('red');
  if (color === 'blue') div.classList.add('blue');
  
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 4; col++) {
      const px = document.createElement('div');
      px.className = 'px' + (pattern[row][col] ? ' on' : '');
      div.appendChild(px);
    }
  }
  
  return div;
}

function formatNumberShort(num) {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  } else if (num >= 10000) {
    return (num / 1000).toFixed(0) + 'K';
  } else if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
}

function renderPixelNumber(container, num, color = 'white') {
  container.innerHTML = '';
  const str = formatNumberShort(num);
  
  for (const char of str) {
    const digit = createPixelDigit(char, color);
    if (digit) container.appendChild(digit);
  }
}

function showScreen(screen) {
  [searchScreen, confirmScreen, counterScreen].forEach(s => s.classList.remove('active'));
  screen.classList.add('active');
}

function switchMetric(index) {
  if (index < 0 || index > 2) return;
  currentMetricIndex = index;
  
  metricPanels.forEach((panel, i) => {
    panel.classList.toggle('active', i === index);
  });
  
  dots.forEach((dot, i) => {
    dot.classList.toggle('active', i === index);
  });
}

function handleSwipe() {
  const diff = touchStartX - touchEndX;
  const threshold = 50;
  
  if (Math.abs(diff) > threshold) {
    if (diff > 0) {
      if (currentMetricIndex === 1) switchMetric(0);
      else if (currentMetricIndex === 2) switchMetric(1);
    } else {
      if (currentMetricIndex === 1) switchMetric(2);
      else if (currentMetricIndex === 0) switchMetric(1);
    }
  }
}

if (swipeContainer) {
  swipeContainer.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });

  swipeContainer.addEventListener('touchend', (e) => {
    touchEndX = e.changedTouches[0].screenX;
    handleSwipe();
  }, { passive: true });

  swipeContainer.addEventListener('mousedown', (e) => {
    touchStartX = e.screenX;
  });

  swipeContainer.addEventListener('mouseup', (e) => {
    touchEndX = e.screenX;
    handleSwipe();
  });
}

dots.forEach((dot, i) => {
  dot.addEventListener('click', () => switchMetric(i));
});

async function searchChannel(query) {
  searchBtn.classList.add('loading');
  searchError.textContent = '';
  
  try {
    const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Channel not found');
    }
    
    return data;
  } catch (error) {
    throw error;
  } finally {
    searchBtn.classList.remove('loading');
  }
}

async function fetchLiveData() {
  if (!currentChannel) return;
  
  try {
    const countResponse = await fetch(`/api/count/${currentChannel.channelId}?handle=${encodeURIComponent(currentChannel.handle)}`);
    const countData = await countResponse.json();
    
    if (countData.subscriberCount !== undefined && countData.subscriberCount > 0) {
      renderPixelNumber(subsDisplay, countData.subscriberCount, 'white');
    }
    
    const statsResponse = await fetch(`/api/stats/${currentChannel.channelId}?handle=${encodeURIComponent(currentChannel.handle)}`);
    const statsData = await statsResponse.json();
    
    if (statsData.views !== undefined) {
      renderPixelNumber(viewsDisplay, statsData.views, 'white');
    }
    
    if (statsData.likes !== undefined) {
      renderPixelNumber(likesDisplay, statsData.likes, 'white');
    }
  } catch (error) {
    console.error('Failed to fetch live data:', error);
  }
}

function startLiveUpdates() {
  stopLiveUpdates();
  fetchLiveData();
  countUpdateInterval = setInterval(fetchLiveData, 5000);
}

function stopLiveUpdates() {
  if (countUpdateInterval) {
    clearInterval(countUpdateInterval);
    countUpdateInterval = null;
  }
}

searchForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const query = searchInput.value.trim();
  
  if (!query) {
    searchError.textContent = 'Please enter a YouTube handle or URL';
    return;
  }
  
  try {
    const channel = await searchChannel(query);
    currentChannel = channel;
    
    channelAvatar.src = `/api/avatar?url=${encodeURIComponent(channel.avatar)}`;
    channelName.textContent = channel.title;
    channelHandle.textContent = channel.handle;
    
    showScreen(confirmScreen);
  } catch (error) {
    searchError.textContent = error.message || 'Channel not found. Please check the handle and try again.';
  }
});

confirmYes.addEventListener('click', () => {
  renderPixelNumber(subsDisplay, 0, 'white');
  renderPixelNumber(viewsDisplay, 0, 'white');
  renderPixelNumber(likesDisplay, 0, 'white');
  
  currentMetricIndex = 1;
  switchMetric(1);
  
  renderPixelNumber(subsDisplay, currentChannel.subscriberCount, 'white');
  
  showScreen(counterScreen);
  startLiveUpdates();
});

confirmNo.addEventListener('click', () => {
  currentChannel = null;
  searchInput.value = '';
  showScreen(searchScreen);
  searchInput.focus();
});

backBtn.addEventListener('click', () => {
  stopLiveUpdates();
  currentChannel = null;
  searchInput.value = '';
  showScreen(searchScreen);
  searchInput.focus();
});

searchInput.focus();
