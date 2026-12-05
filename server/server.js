// Local development server:  cd server && npm install && npm start
const { app, connect } = require('./app');
const PORT = process.env.PORT || 3000;

connect()
  .then(() => app.listen(PORT, () => console.log(`IDGen Pro running at http://localhost:${PORT}`)))
  .catch(e => { console.error('MongoDB connection failed:', e.message); process.exit(1); });
