const express = require('express');
const cors = require('cors');
const mysql = require('mysql2');
const path = require('path');
const app = express();

app.use(cors());
app.use(express.json());

// Serve all HTML files from parent folder
app.use(express.static(path.join(__dirname, '..')));

// MySQL connection
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'San@2327', // your password
    database: 'life_admin'
});

db.connect(err => {
    if (err) {
        console.log('❌ MySQL failed:', err.message);
    } else {
        console.log('✅ Connected to MySQL');
    }
});

app.get('/', (req, res) => {
    res.send('Life Admin Backend Working!');
});

// ==================== USERS ====================
app.post('/api/register', (req, res) => {
    const { email, password, fname, lname, phone, role } = req.body;
    if (!email || !password || !fname || !lname) {
        return res.status(400).json({ error: 'Please fill all required fields' });
    }
    db.query(
        'INSERT INTO users (email, password_hash, first_name, last_name, phone, role) VALUES (?, ?, ?, ?, ?, ?)',
        [email, password, fname, lname, phone || '', role || 'User'],
        (err, result) => {
            if (err) {
                return res.status(400).json({ error: 'Email already exists' });
            }
            res.json({
                success: true,
                user: { id: result.insertId, email, fname, lname, role: role || 'User' }
            });
        }
    );
});

app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ error: 'Please enter email and password' });
    }
    db.query(
        'SELECT * FROM users WHERE email = ? AND password_hash = ?',
        [email, password],
        (err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            if (results.length > 0) {
                const user = results[0];
                res.json({
                    success: true,
                    user: {
                        id: user.id,
                        email: user.email,
                        fname: user.first_name,
                        lname: user.last_name,
                        role: user.role,
                        phone: user.phone
                    }
                });
            } else {
                res.status(401).json({ error: 'Invalid email or password' });
            }
        }
    );
});

// ==================== DOCUMENTS ====================
app.get('/api/documents', (req, res) => {
    db.query('SELECT * FROM documents WHERE user_id = 1 ORDER BY created_at DESC', (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

app.post('/api/documents', (req, res) => {
    const doc = req.body;
    const id = 'DOC' + Date.now();
    db.query(
        'INSERT INTO documents (id, user_id, type, document_number, issue_date, expiry_date, issuing_authority, notes, file_name, file_size) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [id, 1, doc.type, doc.num, doc.issue || null, doc.expiry || null, doc.auth, doc.notes, doc.file?.name || null, doc.file?.size || null],
        (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, id });
        }
    );
});

app.delete('/api/documents/:id', (req, res) => {
    db.query('DELETE FROM documents WHERE id = ?', [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

// ==================== BILLS ====================
app.get('/api/bills', (req, res) => {
    db.query('SELECT * FROM bills WHERE user_id = 1 ORDER BY created_at DESC', (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

app.post('/api/bills', (req, res) => {
    const bill = req.body;
    const id = 'BILL' + Date.now();
    db.query(
        'INSERT INTO bills (id, user_id, name, category, amount, due_date, status, payment_method, upi_id, notes, file_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [id, 1, bill.name, bill.category, bill.amt, bill.due || null, bill.status || 'unpaid', bill.payMethod, bill.upiId, bill.notes, bill.file?.name || null],
        (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, id });
        }
    );
});

app.put('/api/bills/:id', (req, res) => {
    const { status } = req.body;
    db.query('UPDATE bills SET status = ? WHERE id = ?', [status, req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

app.delete('/api/bills/:id', (req, res) => {
    db.query('DELETE FROM bills WHERE id = ?', [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

// ==================== SUBSCRIPTIONS ====================
app.get('/api/subscriptions', (req, res) => {
    db.query('SELECT * FROM subscriptions WHERE user_id = 1 ORDER BY created_at DESC', (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

app.post('/api/subscriptions', (req, res) => {
    const sub = req.body;
    const id = 'SUB' + Date.now();
    db.query(
        'INSERT INTO subscriptions (id, user_id, name, category, amount, billing_cycle, next_renewal, payment_method, upi_id, notes, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [id, 1, sub.name, sub.cat, sub.amt, sub.cycle, sub.renewal || null, sub.payMethod, sub.upiId, sub.notes, sub.active ? 1 : 0],
        (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, id });
        }
    );
});

app.put('/api/subscriptions/:id', (req, res) => {
    const { active } = req.body;
    db.query('UPDATE subscriptions SET is_active = ? WHERE id = ?', [active ? 1 : 0, req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

app.delete('/api/subscriptions/:id', (req, res) => {
    db.query('DELETE FROM subscriptions WHERE id = ?', [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

// ==================== TASKS ====================
app.get('/api/tasks', (req, res) => {
    db.query('SELECT * FROM tasks WHERE user_id = 1 ORDER BY created_at DESC', (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

app.post('/api/tasks', (req, res) => {
    const task = req.body;
    const id = 'TASK' + Date.now();
    db.query(
        'INSERT INTO tasks (id, user_id, type, title, category, priority, due_date, repeat_frequency, progress, notes, is_done) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [id, 1, task.type, task.title, task.cat, task.pri, task.due || null, task.repeat, task.progress || 0, task.notes, task.done ? 1 : 0],
        (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, id });
        }
    );
});

app.put('/api/tasks/:id', (req, res) => {
    const { is_done } = req.body;
    db.query('UPDATE tasks SET is_done = ? WHERE id = ?', [is_done ? 1 : 0, req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

app.delete('/api/tasks/:id', (req, res) => {
    db.query('DELETE FROM tasks WHERE id = ?', [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

// ==================== SECURE NOTES ====================
app.get('/api/securenotes', (req, res) => {
    db.query('SELECT * FROM secure_notes WHERE user_id = 1 ORDER BY created_at DESC', (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

app.post('/api/securenotes', (req, res) => {
    const note = req.body;
    const id = 'SN' + Date.now();
    db.query(
        'INSERT INTO secure_notes (id, user_id, type, title, content, account, username, password, url, description, tag) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [id, 1, note.type, note.title, note.content || null, note.account || null, note.username || null, note.password || null, note.url || null, note.description || null, note.tag || null],
        (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, id });
        }
    );
});

app.put('/api/securenotes/:id', (req, res) => {
    const note = req.body;
    db.query(
        'UPDATE secure_notes SET type=?, title=?, content=?, account=?, username=?, password=?, url=?, description=?, tag=?, updated_at=NOW() WHERE id=?',
        [note.type, note.title, note.content || null, note.account || null, note.username || null, note.password || null, note.url || null, note.description || null, note.tag || null, req.params.id],
        (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true });
        }
    );
});

app.delete('/api/securenotes/:id', (req, res) => {
    db.query('DELETE FROM secure_notes WHERE id = ?', [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`🚀 Server on http://localhost:${PORT}`);
    console.log(`✅ All modules API ready!`);
    console.log(`📁 Your website is at http://localhost:${PORT}/index.html`);
});