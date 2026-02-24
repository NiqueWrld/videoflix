const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

// Base videos directory
const VIDEOS_DIR = path.join(__dirname, '..');

// Load databases
const DB_PATH = path.join(__dirname, 'db.json');
const USERS_PATH = path.join(__dirname, 'users.json');
let db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
let usersDb = JSON.parse(fs.readFileSync(USERS_PATH, 'utf8'));

// Save databases
function saveDb() {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

function saveUsersDb() {
  fs.writeFileSync(USERS_PATH, JSON.stringify(usersDb, null, 2));
}

// Middleware
app.use(express.json());

// Serve static HTML from public folder
app.use(express.static(path.join(__dirname, 'public')));

// Serve video files
app.use(express.static(VIDEOS_DIR));

// API: Get all movies with metadata
app.get('/api/movies', (req, res) => {
  const moviesDir = path.join(VIDEOS_DIR, 'Movies');
  try {
    const files = fs.readdirSync(moviesDir).filter(f => 
      f.endsWith('.mp4') || f.endsWith('.avi') || f.endsWith('.mkv')
    );
    
    // Merge with database metadata
    const moviesWithMeta = files.map(filename => {
      const dbMovie = db.movies.find(m => m.filename === filename);
      if (dbMovie) {
        return { ...dbMovie, filename };
      }
      return {
        filename,
        title: filename.replace(/\.(mp4|avi|mkv)$/i, '').replace(/_/g, ' '),
        year: null,
        genre: [],
        rating: null,
        duration: null,
        description: null
      };
    });
    
    res.json(moviesWithMeta);
  } catch (err) {
    res.status(500).json({ error: 'Could not read movies directory' });
  }
});

// API: Get movie by ID
app.get('/api/movies/:id', (req, res) => {
  const movie = db.movies.find(m => m.id === parseInt(req.params.id));
  if (movie) {
    res.json(movie);
  } else {
    res.status(404).json({ error: 'Movie not found' });
  }
});

// API: Update movie metadata
app.put('/api/movies/:id', (req, res) => {
  const index = db.movies.findIndex(m => m.id === parseInt(req.params.id));
  if (index !== -1) {
    db.movies[index] = { ...db.movies[index], ...req.body };
    saveDb();
    res.json(db.movies[index]);
  } else {
    res.status(404).json({ error: 'Movie not found' });
  }
});

// API: Add new movie metadata
app.post('/api/movies', (req, res) => {
  const newId = Math.max(...db.movies.map(m => m.id), 0) + 1;
  const newMovie = { id: newId, ...req.body };
  db.movies.push(newMovie);
  saveDb();
  res.status(201).json(newMovie);
});

// API: Get all TV shows with metadata
app.get('/api/tv-shows', (req, res) => {
  const tvDir = path.join(VIDEOS_DIR, 'TV_Shows');
  try {
    const folders = fs.readdirSync(tvDir, { withFileTypes: true })
      .filter(d => d.isDirectory())
      .map(d => d.name);
    
    // Merge with database metadata
    const showsWithMeta = folders.map(name => {
      const dbShow = db.tvShows.find(s => s.name === name);
      if (dbShow) {
        return { ...dbShow, name };
      }
      return {
        name,
        title: name.replace(/_/g, ' '),
        year: null,
        genre: [],
        rating: null,
        description: null,
        seasons: []
      };
    });
    
    res.json(showsWithMeta);
  } catch (err) {
    res.status(500).json({ error: 'Could not read TV shows directory' });
  }
});

// API: Get TV show by ID
app.get('/api/tv-shows/id/:id', (req, res) => {
  const show = db.tvShows.find(s => s.id === parseInt(req.params.id));
  if (show) {
    res.json(show);
  } else {
    res.status(404).json({ error: 'Show not found' });
  }
});

// API: Update TV show metadata
app.put('/api/tv-shows/id/:id', (req, res) => {
  const index = db.tvShows.findIndex(s => s.id === parseInt(req.params.id));
  if (index !== -1) {
    db.tvShows[index] = { ...db.tvShows[index], ...req.body };
    saveDb();
    res.json(db.tvShows[index]);
  } else {
    res.status(404).json({ error: 'Show not found' });
  }
});

// API: List seasons for a show
app.get('/api/tv-shows/:show', (req, res) => {
  const showDir = path.join(VIDEOS_DIR, 'TV_Shows', req.params.show);
  try {
    const seasons = fs.readdirSync(showDir, { withFileTypes: true })
      .filter(d => d.isDirectory())
      .map(d => d.name);
    
    // Get metadata if available
    const dbShow = db.tvShows.find(s => s.name === req.params.show);
    const seasonsWithMeta = seasons.map(folder => {
      if (dbShow && dbShow.seasons) {
        const seasonMeta = dbShow.seasons.find(s => s.folder === folder);
        if (seasonMeta) {
          return { folder, ...seasonMeta };
        }
      }
      return { folder, title: folder.replace(/_/g, ' ') };
    });
    
    res.json(seasonsWithMeta);
  } catch (err) {
    res.status(500).json({ error: 'Show not found' });
  }
});

// API: List episodes in a season
app.get('/api/tv-shows/:show/:season', (req, res) => {
  const seasonDir = path.join(VIDEOS_DIR, 'TV_Shows', req.params.show, req.params.season);
  try {
    const episodes = fs.readdirSync(seasonDir).filter(f => 
      f.endsWith('.mp4') || f.endsWith('.avi') || f.endsWith('.mkv')
    );
    res.json(episodes);
  } catch (err) {
    res.status(500).json({ error: 'Season not found' });
  }
});

// API: Get all genres
app.get('/api/genres', (req, res) => {
  res.json(db.genres);
});

// API: Get movies by genre
app.get('/api/genres/:genre/movies', (req, res) => {
  const genre = req.params.genre;
  const movies = db.movies.filter(m => m.genre && m.genre.includes(genre));
  res.json(movies);
});

// API: Get TV shows by genre
app.get('/api/genres/:genre/tv-shows', (req, res) => {
  const genre = req.params.genre;
  const shows = db.tvShows.filter(s => s.genre && s.genre.includes(genre));
  res.json(shows);
});

// API: Watch history
app.get('/api/watch-history', (req, res) => {
  res.json(usersDb.watchHistory);
});

app.post('/api/watch-history', (req, res) => {
  const entry = {
    id: Date.now(),
    ...req.body,
    watchedAt: new Date().toISOString()
  };
  usersDb.watchHistory.unshift(entry);
  if (usersDb.watchHistory.length > 100) usersDb.watchHistory.pop();
  saveUsersDb();
  res.status(201).json(entry);
});

// API: Favorites
app.get('/api/favorites', (req, res) => {
  res.json(usersDb.favorites);
});

app.post('/api/favorites', (req, res) => {
  const exists = usersDb.favorites.find(f => 
    f.type === req.body.type && f.itemId === req.body.itemId
  );
  if (!exists) {
    const entry = {
      id: Date.now(),
      ...req.body,
      addedAt: new Date().toISOString()
    };
    usersDb.favorites.push(entry);
    saveUsersDb();
    res.status(201).json(entry);
  } else {
    res.json(exists);
  }
});

app.delete('/api/favorites/:id', (req, res) => {
  const index = usersDb.favorites.findIndex(f => f.id === parseInt(req.params.id));
  if (index !== -1) {
    usersDb.favorites.splice(index, 1);
    saveUsersDb();
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Favorite not found' });
  }
});

// API: Continue watching
app.get('/api/continue-watching', (req, res) => {
  res.json(usersDb.continueWatching);
});

app.post('/api/continue-watching', (req, res) => {
  const existing = usersDb.continueWatching.findIndex(c => 
    c.type === req.body.type && c.path === req.body.path
  );
  
  const entry = {
    id: existing !== -1 ? usersDb.continueWatching[existing].id : Date.now(),
    ...req.body,
    updatedAt: new Date().toISOString()
  };
  
  if (existing !== -1) {
    usersDb.continueWatching[existing] = entry;
  } else {
    usersDb.continueWatching.unshift(entry);
  }
  
  if (usersDb.continueWatching.length > 20) usersDb.continueWatching.pop();
  saveUsersDb();
  res.json(entry);
});

// Get local network IP
const os = require('os');
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

app.listen(PORT, '0.0.0.0', () => {
  const localIP = getLocalIP();
  console.log(`\nVideo server running on:`);
  console.log(`  Local:   http://localhost:${PORT}`);
  console.log(`  Network: http://${localIP}:${PORT}`);
  console.log(`\nAPI Endpoints:`);
  console.log(`  GET  /api/movies                    - List all movies with metadata`);
  console.log(`  GET  /api/movies/:id                - Get movie by ID`);
  console.log(`  PUT  /api/movies/:id                - Update movie metadata`);
  console.log(`  POST /api/movies                    - Add new movie`);
  console.log(`  GET  /api/tv-shows                  - List all TV shows with metadata`);
  console.log(`  GET  /api/tv-shows/:show            - List seasons`);
  console.log(`  GET  /api/tv-shows/:show/:season    - List episodes`);
  console.log(`  GET  /api/genres                    - List all genres`);
  console.log(`  GET  /api/genres/:genre/movies      - Movies by genre`);
  console.log(`  GET  /api/genres/:genre/tv-shows    - TV shows by genre`);
  console.log(`  GET  /api/watch-history             - Watch history`);
  console.log(`  GET  /api/favorites                 - Favorites list`);
  console.log(`  GET  /api/continue-watching         - Continue watching list`);
});
