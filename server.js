const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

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
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8'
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

async function fetchSubscriberCount(channelId, handle) {
  const channelUrl = handle 
    ? `https://www.youtube.com/${handle}` 
    : `https://www.youtube.com/channel/${channelId}`;
  
  try {
    const response = await fetch(channelUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }
    });
    
    if (!response.ok) {
      return null;
    }
    
    const html = await response.text();
    
    const subContentMatch = html.match(/"content":"([\d,\.]+[KMB]?)\s*subscribers?"/i);
    if (subContentMatch) {
      return parseSubscriberText(subContentMatch[1]);
    }
    
    const subTextMatch = html.match(/"text":"([\d,\.]+[KMB]?)\s*subscribers?"/i);
    if (subTextMatch) {
      return parseSubscriberText(subTextMatch[1]);
    }
    
    return null;
  } catch (error) {
    console.error('Error fetching subscriber count:', error.message);
    return null;
  }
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

app.get('/api/count/:channelId', async (req, res) => {
  const { channelId } = req.params;
  const { handle } = req.query;
  
  if (!channelId) {
    return res.status(400).json({ error: 'Channel ID is required' });
  }
  
  const count = await fetchSubscriberCount(channelId, handle);
  
  if (count === null) {
    return res.status(500).json({ error: 'Failed to fetch subscriber count' });
  }
  
  res.json({ 
    channelId, 
    subscriberCount: count,
    timestamp: Date.now()
  });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`YouTube Subscriber Counter running on http://0.0.0.0:${PORT}`);
});
