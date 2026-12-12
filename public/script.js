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

const subscriberCount = document.getElementById('subscriber-count');
const viewsCount = document.getElementById('views-count');
const likesCount = document.getElementById('likes-count');
const backBtn = document.getElementById('back-btn');
const swipeContainer = document.getElementById('swipe-container');
const dots = document.querySelectorAll('.dot');
const metricPanels = document.querySelectorAll('.metric-panel');

let currentChannel = null;
let countUpdateInterval = null;
let currentMetricIndex = 1; // 0=likes, 1=subs, 2=views
let displayedCounts = { subs: 0, views: 0, likes: 0 };
let touchStartX = 0;
let touchEndX = 0;

function showScreen(screen) {
  [searchScreen, confirmScreen, counterScreen].forEach(s => s.classList.remove('active'));
  screen.classList.add('active');
}

function formatNumber(num) {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  } else if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toLocaleString('en-US');
}

function animateCount(element, targetCount, key, duration = 500) {
  const startCount = displayedCounts[key];
  const diff = targetCount - startCount;
  const startTime = performance.now();
  
  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    
    const easeOut = 1 - Math.pow(1 - progress, 3);
    const currentCount = Math.round(startCount + diff * easeOut);
    
    element.textContent = formatNumber(currentCount);
    displayedCounts[key] = currentCount;
    
    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }
  
  requestAnimationFrame(update);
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
      // Swipe left
      if (currentMetricIndex === 1) switchMetric(0); // subs -> likes
      else if (currentMetricIndex === 2) switchMetric(1); // views -> subs
    } else {
      // Swipe right
      if (currentMetricIndex === 1) switchMetric(2); // subs -> views
      else if (currentMetricIndex === 0) switchMetric(1); // likes -> subs
    }
  }
}

// Touch events for swipe
if (swipeContainer) {
  swipeContainer.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });

  swipeContainer.addEventListener('touchend', (e) => {
    touchEndX = e.changedTouches[0].screenX;
    handleSwipe();
  }, { passive: true });

  // Mouse events for desktop
  swipeContainer.addEventListener('mousedown', (e) => {
    touchStartX = e.screenX;
  });

  swipeContainer.addEventListener('mouseup', (e) => {
    touchEndX = e.screenX;
    handleSwipe();
  });
}

// Click on dots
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
    // Fetch subscriber count
    const countResponse = await fetch(`/api/count/${currentChannel.channelId}?handle=${encodeURIComponent(currentChannel.handle)}`);
    const countData = await countResponse.json();
    
    if (countData.subscriberCount !== undefined && countData.subscriberCount > 0) {
      if (countData.subscriberCount !== displayedCounts.subs) {
        animateCount(subscriberCount, countData.subscriberCount, 'subs');
      }
    }
    
    // Fetch stats (views, likes)
    const statsResponse = await fetch(`/api/stats/${currentChannel.channelId}?handle=${encodeURIComponent(currentChannel.handle)}`);
    const statsData = await statsResponse.json();
    
    if (statsData.views !== undefined) {
      if (statsData.views !== displayedCounts.views) {
        animateCount(viewsCount, statsData.views, 'views');
      }
    }
    
    if (statsData.likes !== undefined) {
      if (statsData.likes !== displayedCounts.likes) {
        animateCount(likesCount, statsData.likes, 'likes');
      }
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
  displayedCounts = { subs: 0, views: 0, likes: 0 };
  subscriberCount.textContent = '0';
  viewsCount.textContent = '0';
  likesCount.textContent = '0';
  
  // Start with subs panel
  currentMetricIndex = 1;
  switchMetric(1);
  
  // Initial animation
  animateCount(subscriberCount, currentChannel.subscriberCount, 'subs', 800);
  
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
  displayedCounts = { subs: 0, views: 0, likes: 0 };
  searchInput.value = '';
  showScreen(searchScreen);
  searchInput.focus();
});

searchInput.focus();
