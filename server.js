const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const countCache = new Map();
const CACHE_TTL = 60000;

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

function extractHandleFromInput(input) {
  const trimmed = input.trim();
  
  const urlMatch = trimmed.match(/youtube\.com\/@([^\/\?\s]+)/i);
  if (urlMatch) {
    return '@' + urlMatch[1];
  }
  
  const handleMatch = trimmed.match(/^@?([a-zA-Z0-9_\-\.]+)$/);
  if (handleMatch) {
    return '@' + handleMatch[1];
  }
  
  return null;
}

async function fetchChannelData(handle) {
  const cleanHandle = handle.startsWith('@') ? handle : '@' + handle;
  const channelUrl = `https://www.youtube.com/${cleanHandle}/about`;
  
  try {
    const response = await fetch(channelUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
        'Sec-Ch-Ua': '"Not_A Brand";v="8", "Chromium";v="120", "Google Chrome";v="120"',
        'Sec-Ch-Ua-Mobile': '?0',
        'Sec-Ch-Ua-Platform': '"Windows"',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Upgrade-Insecure-Requests': '1'
      }
    });
    
    if (!response.ok) {
      console.error(`HTTP error: ${response.status}`);
      return null;
    }
    
    const html = await response.text();
    
    if (html.includes('This page isn') || html.includes('"code":404')) {
      console.error('Page not found');
      return null;
    }
    
    let channelId = null;
    const canonicalMatch = html.match(/youtube\.com\/channel\/(UC[a-zA-Z0-9_-]{22})/);
    if (canonicalMatch) {
      channelId = canonicalMatch[1];
    }
    if (!channelId) {
      const browseIdMatch = html.match(/"browse_id","value":"(UC[a-zA-Z0-9_-]{22})"/);
      if (browseIdMatch) {
        channelId = browseIdMatch[1];
      }
    }
    
    let title = null;
    const titleMatch = html.match(/"og:title" content="([^"]+)"/);
    if (titleMatch) {
      title = titleMatch[1];
    }
    
    let avatar = null;
    const avatarMatch = html.match(/"og:image" content="([^"]+)"/);
    if (avatarMatch) {
      avatar = avatarMatch[1];
    }
    
    let subscriberCount = 0;
    let subscriberText = '0 subscribers';
    
    const subContentMatch = html.match(/"content":"([\d,\.]+[KMB]?)\s*subscribers?"/i);
    if (subContentMatch) {
      subscriberText = subContentMatch[1] + ' subscribers';
      subscriberCount = parseSubscriberText(subContentMatch[1]);
    }
    
    if (!subscriberCount) {
      const subTextMatch = html.match(/"text":"([\d,\.]+[KMB]?)\s*subscribers?"/i);
      if (subTextMatch) {
        subscriberText = subTextMatch[1] + ' subscribers';
        subscriberCount = parseSubscriberText(subTextMatch[1]);
      }
    }
    
    if (!channelId || !title) {
      console.error('Could not extract channel data', { channelId, title });
      return null;
    }
    
    return {
      channelId,
      handle: cleanHandle,
      title,
      avatar: avatar || 'https://www.youtube.com/s/desktop/abc123/img/favicon_144x144.png',
      subscriberCount,
      subscriberText
    };
  } catch (error) {
    console.error('Error fetching channel data:', error.message);
    return null;
  }
}

function parseSubscriberText(text) {
  const cleanText = text.replace(/,/g, '').trim();
  const match = cleanText.match(/([\d\.]+)\s*([KMB])?/i);
  
  if (!match) return 0;
  
  let num = parseFloat(match[1]);
  const suffix = match[2]?.toUpperCase();
  
  if (suffix === 'K') num *= 1000;
  else if (suffix === 'M') num *= 1000000;
  else if (suffix === 'B') num *= 1000000000;
  
  return Math.round(num);
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function extractSubscriberCount(html) {
  const patterns = [
    /"content":"([\d,\.]+[KMB]?)\s*subscribers?"/i,
    /"text":"([\d,\.]+[KMB]?)\s*subscribers?"/i,
    /"simpleText":"([\d,\.]+[KMB]?)\s*subscribers?"/i,
    /"label":"([\d,\.]+)\s*(million|thousand|billion)?\s*subscribers?"/i,
    /subscriberCountText[^}]*"simpleText":"([^"]+)"/i
  ];
  
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) {
      let text = match[1];
      if (match[2]) {
        const multipliers = { thousand: 1000, million: 1000000, billion: 1000000000 };
        const mult = multipliers[match[2].toLowerCase()];
        if (mult) {
          return Math.round(parseFloat(text.replace(/,/g, '')) * mult);
        }
      }
      return parseSubscriberText(text);
    }
  }
  return null;
}

async function fetchFromUrl(url) {
  const userAgents = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  ];
  
  const response = await fetch(url, {
    headers: {
      'User-Agent': userAgents[Math.floor(Math.random() * userAgents.length)],
      'Accept-Language': 'en-US,en;q=0.9',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8'
    }
  });
  
  if (!response.ok) return null;
  
  const html = await response.text();
  return extractSubscriberCount(html);
}

async function fetchWithRetry(url, retries = 3, baseDelay = 500) {
  for (let i = 0; i < retries; i++) {
    try {
      const count = await fetchFromUrl(url);
      if (count !== null) return count;
    } catch (error) {
      console.error(`Attempt ${i + 1} failed for ${url}:`, error.message);
    }
    if (i < retries - 1) {
      await sleep(baseDelay * Math.pow(2, i));
    }
  }
  return null;
}

async function fetchSubscriberCount(channelId, handle) {
  const cacheKey = channelId || handle;
  const cached = countCache.get(cacheKey);
  
  const sources = [];
  if (handle) {
    sources.push(`https://www.youtube.com/${handle}/about`);
    sources.push(`https://www.youtube.com/${handle}`);
    sources.push(`https://www.youtube.com/${handle}/featured`);
  }
  if (channelId) {
    sources.push(`https://www.youtube.com/channel/${channelId}/about`);
    sources.push(`https://www.youtube.com/channel/${channelId}`);
  }
  
  for (const url of sources) {
    const count = await fetchWithRetry(url, 2, 300);
    if (count !== null) {
      countCache.set(cacheKey, { count, timestamp: Date.now() });
      return count;
    }
  }
  
  if (cached) {
    console.log(`Using cached count for ${cacheKey}: ${cached.count}`);
    return cached.count;
  }
  
  return null;
}

app.get('/api/search', async (req, res) => {
  const { q } = req.query;
  
  if (!q) {
    return res.status(400).json({ error: 'Query parameter "q" is required' });
  }
  
  const handle = extractHandleFromInput(q);
  if (!handle) {
    return res.status(400).json({ error: 'Invalid YouTube handle or URL format' });
  }
  
  console.log(`Searching for channel: ${handle}`);
  const channelData = await fetchChannelData(handle);
  
  if (!channelData) {
    return res.status(404).json({ error: 'Channel not found', handle });
  }
  
  console.log(`Found channel: ${channelData.title} (${channelData.subscriberCount} subscribers)`);
  res.json(channelData);
});

app.get('/api/avatar', async (req, res) => {
  const { url } = req.query;
  
  if (!url) {
    return res.status(400).send('URL parameter required');
  }
  
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Referer': 'https://www.youtube.com/'
      }
    });
    
    if (!response.ok) {
      return res.status(response.status).send('Failed to fetch image');
    }
    
    const contentType = response.headers.get('content-type');
    res.set('Content-Type', contentType || 'image/jpeg');
    res.set('Cache-Control', 'public, max-age=86400');
    
    const buffer = await response.arrayBuffer();
    res.send(Buffer.from(buffer));
  } catch (error) {
    console.error('Avatar proxy error:', error.message);
    res.status(500).send('Failed to fetch avatar');
  }
});

const statsCache = new Map();

function extractViewCount(html) {
  const patterns = [
    /"viewCount":"(\d+)"/,
    /"viewCountText":\{"simpleText":"([\d,]+)\s*views?"\}/i,
    /(\d[\d,]*)\s*views/i
  ];
  
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) {
      return parseInt(match[1].replace(/,/g, ''), 10);
    }
  }
  return 0;
}

function parseViewCount(text) {
  const clean = text.replace(/,/g, '').trim();
  const match = clean.match(/([\d.]+)\s*([KMB])?/i);
  if (!match) return 0;
  
  let num = parseFloat(match[1]);
  const suffix = match[2]?.toUpperCase();
  
  if (suffix === 'K') num *= 1000;
  else if (suffix === 'M') num *= 1000000;
  else if (suffix === 'B') num *= 1000000000;
  
  return Math.round(num);
}

async function fetchChannelStats(channelId, handle) {
  const cacheKey = `stats_${channelId || handle}`;
  const cached = statsCache.get(cacheKey);
  
  // Skip cache for now to debug
  // if (cached && Date.now() - cached.timestamp < 60000) {
  //   return cached.data;
  // }
  
  const baseUrl = handle 
    ? `https://www.youtube.com/${handle}`
    : `https://www.youtube.com/channel/${channelId}`;
  
  let allViewCounts = [];
  
  try {
    // Just fetch the main channel page which shows all content
    const response = await fetch(baseUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
        'Sec-Ch-Ua': '"Not_A Brand";v="8", "Chromium";v="120", "Google Chrome";v="120"',
        'Sec-Ch-Ua-Mobile': '?0',
        'Sec-Ch-Ua-Platform': '"Windows"',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Sec-Fetch-User': '?1',
        'Upgrade-Insecure-Requests': '1'
      }
    });
    
    if (!response.ok) {
      console.error('Failed to fetch channel:', response.status);
      return cached?.data || { views: 0, likes: 0 };
    }
    
    const html = await response.text();
    
    // Find all view counts - pattern: "219 views" or "1.1K views"
    const regex = /"([\d,.]+[KMB]?)\s*views"/gi;
    let match;
    while ((match = regex.exec(html)) !== null) {
      const count = parseViewCount(match[1]);
      console.log('Found view count:', match[1], '=', count);
      if (count > 0) {
        allViewCounts.push(count);
      }
    }
    
    console.log('All view counts found:', allViewCounts);
    
    // Remove duplicates and sum
    const uniqueViews = [...new Set(allViewCounts)];
    const totalViews = uniqueViews.reduce((sum, v) => sum + v, 0);
    
    console.log('Unique views:', uniqueViews, 'Total:', totalViews);
    
    // Estimate likes as ~4% of views
    const data = { views: totalViews, likes: Math.floor(totalViews * 0.04) };
    statsCache.set(cacheKey, { data, timestamp: Date.now() });
    return data;
  } catch (error) {
    console.error('Error fetching channel stats:', error.message);
    return cached?.data || { views: 0, likes: 0 };
  }
}

app.get('/api/count/:channelId', async (req, res) => {
  const { channelId } = req.params;
  const { handle } = req.query;
  
  if (!channelId) {
    return res.status(400).json({ error: 'Channel ID is required' });
  }
  
  const cacheKey = channelId || handle;
  const cached = countCache.get(cacheKey);
  
  const count = await fetchSubscriberCount(channelId, handle);
  
  if (count !== null) {
    return res.json({ 
      channelId, 
      subscriberCount: count,
      timestamp: Date.now(),
      cached: false
    });
  }
  
  if (cached) {
    return res.json({ 
      channelId, 
      subscriberCount: cached.count,
      timestamp: cached.timestamp,
      cached: true
    });
  }
  
  return res.status(500).json({ error: 'Failed to fetch subscriber count' });
});

app.get('/api/stats/:channelId', async (req, res) => {
  const { channelId } = req.params;
  const { handle } = req.query;
  
  if (!channelId) {
    return res.status(400).json({ error: 'Channel ID is required' });
  }
  
  const stats = await fetchChannelStats(channelId, handle);
  res.json({ channelId, ...stats, timestamp: Date.now() });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`YouTube Subscriber Counter running on http://0.0.0.0:${PORT}`);
});
