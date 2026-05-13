// Backend Node.js para Soporte TI
const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');
const path = require('path');
const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname))); // Servir archivos estáticos

// Inicializar base de datos SQLite
const db = new sqlite3.Database('./soporte-ti.db', (err) => {
  if (err) throw err;
  console.log('Conectado a la base de datos SQLite.');
});

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS tickets (
    id TEXT PRIMARY KEY,
    fecha TEXT,
    hora TEXT,
    nombre TEXT,
    centro TEXT,
    asunto TEXT,
    categoria TEXT,
    prioridad TEXT,
    estado TEXT,
    descripcion TEXT
  )`);
});

// Crear ticket
app.post('/api/tickets', (req, res) => {
  const t = req.body;
  const stmt = db.prepare(`INSERT INTO tickets (id, fecha, hora, nombre, centro, asunto, categoria, prioridad, estado, descripcion) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  stmt.run(
    t.ID,
    t.Fecha,
    t.Hora,
    t.Nombre,
    t['Centro de producción'],
    t.Asunto,
    t.Categoría,
    t.Prioridad,
    'Abierto',
    t.Descripción,
    function(err) {
      if (err) {
        res.status(500).json({ error: 'Error al guardar el ticket' });
      } else {
        res.json({ success: true });
      }
    }
  );
  stmt.finalize();
});

// Obtener todos los tickets
app.get('/api/tickets', (req, res) => {
  db.all('SELECT * FROM tickets', [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: 'Error al obtener tickets' });
    } else {
      res.json(rows.map(r => ({
        'ID': r.id,
        'Fecha': r.fecha,
        'Hora': r.hora,
        'Nombre': r.nombre,
        'Centro de producción': r.centro,
        'Asunto': r.asunto,
        'Categoría': r.categoria,
        'Prioridad': r.prioridad,
        'Estado': r.estado,
        'Descripción': r.descripcion
      })));
    }
  });
});

// Actualizar estado de ticket
app.post('/api/tickets/:id/estado', (req, res) => {
  const { id } = req.params;
  const { estado } = req.body;
  db.run('UPDATE tickets SET estado = ? WHERE id = ?', [estado, id], function(err) {
    if (err) {
      res.status(500).json({ error: 'Error al actualizar estado' });
    } else {
      res.json({ success: true });
    }
  });
});

// Exportar tickets como CSV
app.get('/api/tickets/export/csv', (req, res) => {
  db.all('SELECT * FROM tickets', [], (err, rows) => {
    if (err) {
      res.status(500).send('Error al exportar');
      return;
    }
    const cols = ['ID','Fecha','Hora','Nombre','Centro de producción','Asunto','Categoría','Prioridad','Estado','Descripción'];
    const csvRows = rows.map(r => cols.map(c => {
      const val = (r[c.toLowerCase().replace(/ /g, '_')] || '').toString();
      return c === 'Descripción' ? '"' + val.replace(/"/g, '""') + '"' : val;
    }).join(','));
    const csv = '\uFEFF' + [cols.join(','), ...csvRows].join('\n');
    res.header('Content-Type', 'text/csv');
    res.attachment('tickets_ti.csv');
    res.send(csv);
  });
});

// Servir el archivo HTML principal
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'soporte-ti.html'));
});

app.listen(PORT, () => {
  console.log(`Servidor backend escuchando en http://localhost:${PORT}`);
});
