const swipeWrapper = document.querySelector('.swipe-wrapper');
const dots = document.querySelectorAll('.dot');
const subsDisplay = document.getElementById('subs-display');
const viewsDisplay = document.getElementById('views-display');
const likesDisplay = document.getElementById('likes-display');

const CHANNEL_HANDLE = '@ChrisesStories';
let currentMetric = 'subs';
let touchStartX = 0;
let touchEndX = 0;
let countUpdateInterval = null;

const currentValues = {
  subs: 0,
  views: 0,
  likes: 0
};

const METRIC_ORDER = ['views', 'subs', 'likes'];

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

function createPixelDigit(char) {
  const pattern = PIXEL_DIGITS[char];
  if (!pattern) return null;
  
  const div = document.createElement('div');
  div.className = 'pixel-digit';
  div.dataset.char = char;
  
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

function animateDigitRoll(digitEl, fromChar, toChar, delay = 0) {
  const fromPattern = PIXEL_DIGITS[fromChar];
  const toPattern = PIXEL_DIGITS[toChar];
  if (!fromPattern || !toPattern) return;
  
  const pixels = digitEl.querySelectorAll('.px');
  
  setTimeout(() => {
    digitEl.classList.add('rolling');
    
    for (let row = 0; row < 7; row++) {
      setTimeout(() => {
        for (let col = 0; col < 4; col++) {
          const idx = row * 4 + col;
          const px = pixels[idx];
          const shouldBeOn = toPattern[row][col];
          
          if (shouldBeOn && !px.classList.contains('on')) {
            px.classList.add('on', 'flash');
            setTimeout(() => px.classList.remove('flash'), 200);
          } else if (!shouldBeOn && px.classList.contains('on')) {
            px.classList.remove('on');
          }
        }
      }, row * 30);
    }
    
    setTimeout(() => {
      digitEl.classList.remove('rolling');
      digitEl.dataset.char = toChar;
    }, 250);
  }, delay);
}

function renderPixelNumber(container, num, oldNum = 0) {
  const newStr = formatNumberShort(num);
  const oldStr = formatNumberShort(oldNum);
  const existingDigits = container.querySelectorAll('.pixel-digit');
  
  if (existingDigits.length !== newStr.length) {
    container.innerHTML = '';
    for (let i = 0; i < newStr.length; i++) {
      const digit = createPixelDigit(newStr[i]);
      if (digit) container.appendChild(digit);
    }
    return;
  }
  
  for (let i = 0; i < newStr.length; i++) {
    const newChar = newStr[i];
    const oldChar = oldStr[i] || '0';
    const digitEl = existingDigits[i];
    
    if (digitEl && digitEl.dataset.char !== newChar) {
      const delay = (newStr.length - 1 - i) * 80;
      animateDigitRoll(digitEl, oldChar, newChar, delay);
    }
  }
}

function showMetric(metric) {
  currentMetric = metric;
  const index = METRIC_ORDER.indexOf(metric);
  const transform = `translateX(${index * -100}vw)`;
  
  console.log('showMetric:', metric, 'index:', index, 'transform:', transform);
  
  // Views=0, Subs=1, Likes=2
  // translateX(0) = Views, translateX(-100vw) = Subs, translateX(-200vw) = Likes
  swipeWrapper.style.transform = transform;
  
  dots.forEach((dot, i) => {
    dot.classList.toggle('active', i === index);
  });
}

function handleSwipe() {
  const diff = touchStartX - touchEndX;
  const threshold = 50;
  const currentIndex = METRIC_ORDER.indexOf(currentMetric);
  
  if (Math.abs(diff) > threshold) {
    if (diff > 0) {
      // Swiped left -> go to higher index (right panel)
      if (currentIndex < 2) {
        showMetric(METRIC_ORDER[currentIndex + 1]);
      }
    } else {
      // Swiped right -> go to lower index (left panel)
      if (currentIndex > 0) {
        showMetric(METRIC_ORDER[currentIndex - 1]);
      }
    }
  }
}

swipeWrapper.addEventListener('touchstart', (e) => {
  touchStartX = e.changedTouches[0].screenX;
}, { passive: true });

swipeWrapper.addEventListener('touchend', (e) => {
  touchEndX = e.changedTouches[0].screenX;
  handleSwipe();
}, { passive: true });

swipeWrapper.addEventListener('mousedown', (e) => {
  touchStartX = e.screenX;
});

swipeWrapper.addEventListener('mouseup', (e) => {
  touchEndX = e.screenX;
  handleSwipe();
});

dots.forEach((dot, i) => {
  dot.addEventListener('click', () => showMetric(METRIC_ORDER[i]));
});

async function fetchLiveData() {
  try {
    const countResponse = await fetch(`/api/count/ChrisesStories?handle=${encodeURIComponent(CHANNEL_HANDLE)}`);
    const countData = await countResponse.json();
    console.log('countData:', countData);
    
    if (countData.subscriberCount !== undefined && countData.subscriberCount > 0) {
      const oldSubs = currentValues.subs;
      currentValues.subs = countData.subscriberCount;
      if (subsDisplay) renderPixelNumber(subsDisplay, currentValues.subs, oldSubs);
    }
    
    const statsResponse = await fetch(`/api/stats/ChrisesStories?handle=${encodeURIComponent(CHANNEL_HANDLE)}`);
    const statsData = await statsResponse.json();
    console.log('statsData:', statsData);
    
    if (statsData.views !== undefined) {
      const oldViews = currentValues.views;
      currentValues.views = statsData.views;
      console.log('Rendering views:', currentValues.views, 'to', viewsDisplay);
      if (viewsDisplay) renderPixelNumber(viewsDisplay, currentValues.views, oldViews);
    }
    
    if (statsData.likes !== undefined) {
      const oldLikes = currentValues.likes;
      currentValues.likes = statsData.likes;
      if (likesDisplay) renderPixelNumber(likesDisplay, currentValues.likes, oldLikes);
    }
  } catch (error) {
    console.error('Failed to fetch live data:', error);
  }
}

function startLiveUpdates() {
  fetchLiveData();
  countUpdateInterval = setInterval(fetchLiveData, 5000);
}

// Initialize displays with loading state
console.log('Initializing displays...');
console.log('subsDisplay:', subsDisplay);
console.log('viewsDisplay:', viewsDisplay);
console.log('likesDisplay:', likesDisplay);

if (subsDisplay) renderPixelNumber(subsDisplay, 0);
if (viewsDisplay) renderPixelNumber(viewsDisplay, 0);
if (likesDisplay) renderPixelNumber(likesDisplay, 0);

// Start with Subs in the middle
showMetric('subs');

// Start live updates
startLiveUpdates();
