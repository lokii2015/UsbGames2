# YouTube Subscriber Counter

A live YouTube subscriber counter with a clean, dark-themed UI featuring an animated counter display.

## Features

- **Search**: Enter a YouTube handle (e.g., `@ChrisesStories`) or paste a channel URL
- **Confirm**: Preview the channel with avatar, name, and handle before viewing
- **Live Count**: Watch the subscriber count update automatically every 5 seconds with smooth animations

## Screenshots

| Search | Confirm | Counter |
|--------|---------|---------|
| Enter handle or URL | Verify the channel | Live subscriber count |

## Running Locally

```bash
npm install
npm start
```

The app will be available at `http://localhost:3000`

## Deploying to Render

### Build Command
```
npm install
```

### Start Command
```
npm start
```

### Environment Variables

No environment variables are required. The app scrapes public YouTube channel pages to get subscriber counts.

**Note**: The subscriber count is fetched by parsing YouTube's public channel pages. For small to medium channels, this provides exact subscriber counts. For very large channels (millions of subscribers), YouTube displays abbreviated counts (e.g., "530M") which are converted to approximate numbers.

## Technical Details

- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Port**: Binds to `process.env.PORT` (defaults to 3000)
- **Data Source**: YouTube public channel pages (no API key required)
- **Count Accuracy**: Exact for channels under ~1000 subscribers, approximate for larger channels due to YouTube's display format

## API Endpoints

- `GET /api/search?q=<handle>` - Search for a channel by handle or URL
- `GET /api/count/:channelId?handle=<handle>` - Get current subscriber count
