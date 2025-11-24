const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'data', 'app.db');
console.log('Database path:', dbPath);

const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  console.log('Tables in database:');
  db.each(`SELECT name FROM sqlite_master WHERE type='table'`, (err, row) => {
    if (err) {
      console.error('Error:', err);
    } else {
      console.log('- ' + row.name);
      
      // Show table structure
      db.all(`PRAGMA table_info(${row.name})`, (err, columns) => {
        if (err) {
          console.error('Error getting table info:', err);
        } else {
          console.log(`  Columns in ${row.name}:`);
          columns.forEach(col => {
            console.log(`    ${col.name} (${col.type}) ${col.notnull ? 'NOT NULL' : ''} ${col.pk ? 'PRIMARY KEY' : ''}`);
          });
        }
      });
    }
  });
});

// Close database after a short delay to allow queries to complete
setTimeout(() => {
  db.close();
}, 1000);