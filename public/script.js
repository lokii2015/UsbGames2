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

const counterAvatar = document.getElementById('counter-avatar');
const counterChannelName = document.getElementById('counter-channel-name');
const subscriberCount = document.getElementById('subscriber-count');
const backBtn = document.getElementById('back-btn');

let currentChannel = null;
let countUpdateInterval = null;
let currentDisplayedCount = 0;

function showScreen(screen) {
  [searchScreen, confirmScreen, counterScreen].forEach(s => s.classList.remove('active'));
  screen.classList.add('active');
}

function formatNumber(num) {
  return num.toLocaleString('en-US');
}

function animateCount(targetCount, duration = 500) {
  const startCount = currentDisplayedCount;
  const diff = targetCount - startCount;
  const startTime = performance.now();
  
  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    
    const easeOut = 1 - Math.pow(1 - progress, 3);
    const currentCount = Math.round(startCount + diff * easeOut);
    
    subscriberCount.textContent = formatNumber(currentCount);
    currentDisplayedCount = currentCount;
    
    if (progress < 1) {
      requestAnimationFrame(update);
    } else {
      subscriberCount.classList.add('count-updating');
      setTimeout(() => subscriberCount.classList.remove('count-updating'), 300);
    }
  }
  
  requestAnimationFrame(update);
}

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

async function fetchLiveCount() {
  if (!currentChannel) return;
  
  try {
    const response = await fetch(`/api/count/${currentChannel.channelId}?handle=${encodeURIComponent(currentChannel.handle)}`);
    const data = await response.json();
    
    if (data.subscriberCount !== undefined && data.subscriberCount > 0) {
      if (data.subscriberCount !== currentDisplayedCount) {
        animateCount(data.subscriberCount);
      }
    }
  } catch (error) {
    console.error('Failed to fetch live count:', error);
  }
}

function startLiveUpdates() {
  stopLiveUpdates();
  fetchLiveCount();
  countUpdateInterval = setInterval(fetchLiveCount, 5000);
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
  counterAvatar.src = `/api/avatar?url=${encodeURIComponent(currentChannel.avatar)}`;
  counterChannelName.textContent = currentChannel.title;
  
  currentDisplayedCount = 0;
  subscriberCount.textContent = '0';
  animateCount(currentChannel.subscriberCount, 800);
  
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
  currentDisplayedCount = 0;
  searchInput.value = '';
  showScreen(searchScreen);
  searchInput.focus();
});

searchInput.focus();
