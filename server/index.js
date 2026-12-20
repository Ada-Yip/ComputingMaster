const express = require('express');
const cors = require('cors');
require('dotenv').config();
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const database = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const questionCache = new Map();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('client'));

// Caching: icon of web
app.use(express.static('public', {
    maxAge: '7d',
    etag: true,
    setHeaders: (res, path) => {
        if (path.endsWith('icon.svg')) {
            res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
        }
    }
}));

// API Routes
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'ComputingMaster API is running' });
});

app.get('/api/test-db', async (req, res) => {
    try {
        const { data, error } = await database.from('questions').select('*');
        if (error) throw error;
        res.json({
            status: 'success',
            message: 'Read data successfully from Database.',
            count: data.length,
            sample: data[0]
        });
    } catch (error) {
        console.error("Database connection error:", error);
        res.status(500).json({ 
            status: 'error', 
            message: 'Error: Cannot read data.', 
            details: error.message 
        });
    }
});

app.get('/api/questions', async (req, res) => {
    const topic = req.query.topic || null;
    const key = topic || '__all__';
    try {
        let cached = questionCache.get(key);
        if (!cached) {
            let query = database.from('questions').select('*');
            if (topic) query = query.eq('topic', topic);
            const { data, error } = await query;
            if (error) throw error;

            const body = JSON.stringify({ status: 'success', data });
            const etag = '"' + crypto.createHash('md5').update(body).digest('hex') + '"';
            cached = { etag, body };
            questionCache.set(key, cached);
            console.log(`[etag] cache built for ${key}`);
        }
        res.setHeader('ETag', cached.etag);
        res.setHeader('Cache-Control', 'private, max-age=0, must-revalidate');
        if (req.headers['if-none-match'] === cached.etag) {
            console.log(`[etag] 304 ${req.originalUrl}`);
            return res.status(304).end();
        }
        console.log(`[etag] 200 ${req.originalUrl}`);
        res.type('application/json').send(cached.body);
    } catch (err) {
        console.error('Get questions error:', err);
        res.status(500).json({ message: 'Failed to fetch questions.' });
    }
});

app.post('/api/attempts', async (req, res) => {
    try {
        const { uid, answers } = req.body;
        const score = answers.filter(a => a.is_correct).length;
        const total = answers.length;
        const { data: attemptRow, error: attemptError } = await database
            .from('attempts')
            .insert({ uid, score, total_questions: total })
            .select('aid')
            .single();
        if (attemptError) throw attemptError;
        const aid = attemptRow.aid;
        const details = answers.map(a => ({
            aid,
            qid: a.qid,
            selected_answer: a.selected_answer,
            is_correct: a.is_correct
        }));
        const { error: detailsError } = await database
            .from('attempt_details')
            .insert(details);
        if (detailsError) throw detailsError;
        res.json({ success: true, aid, score, total });
    } catch (err) {
        res.status(500).json({ message: err.message || JSON.stringify(err) });
    }
});

app.post('/api/teacher/questions', async (req, res) => {
    const { topic, questions, deletedQids = [] } = req.body || {};
    if (!topic || !Array.isArray(questions) || questions.length === 0) {
        return res.status(400).json({ message: 'topic and questions are required.' });
    }
    try {
        // Edit only: Delete question
        if (deletedQids.length > 0) {
            const { error: delErr } = await database
                .from('questions')
                .delete()
                .in('qid', deletedQids);
            if (delErr) throw delErr;
        }
        // Check qid to determine update (Edit) or insert (Add)
        for (const q of questions) {
            const row = {
                topic,
                question_text: q.question_text,
                options: q.options,
                answer: q.answer,
                explanation: q.explanation || null
            };
            if (q.qid) {
                const { error } = await database
                    .from('questions')
                    .update(row)
                    .eq('qid', q.qid);
                if (error) throw error;
            } else {
                const { error } = await database
                    .from('questions')
                    .insert(row);
                if (error) throw error;
            }
        }
        questionCache.clear();
        res.json({ status: 'success' });
    } catch (err) {
        console.error('Save questions error:', err);
        res.status(500).json({ message: err.message || 'Failed to save questions.' });
    }
});

// Get dashboard statistics
app.get('/api/dashboard/:uid', async (req, res) => {
    const { uid } = req.params;

    try {
        const { data: attempts, error: attemptsError } = await database
            .from('attempts')
            .select('aid, score, total_questions, created_at')
            .eq('uid', uid)
            .order('created_at', { ascending: true });

        if (attemptsError) throw attemptsError;

        const { data: details, error: detailsError } = await database
            .from('attempt_details')
            .select(`
                is_correct,
                attempts!inner(uid),
                questions(topic)
            `)
            .eq('attempts.uid', uid);

        if (detailsError) throw detailsError;

        const topicStats = {};
        details.forEach(detail => {
            const topic = detail.questions.topic;
            if (!topicStats[topic]) {
                topicStats[topic] = { correct: 0, total: 0 };
            }
            topicStats[topic].total += 1;
            if (detail.is_correct) {
                topicStats[topic].correct += 1;
            }
        });

        const proficiency = Object.keys(topicStats).map(topic => {
            const stats = topicStats[topic];
            return {
                topic: topic,
                percentage: Math.round((stats.correct / stats.total) * 100)
            };
        });

        res.json({
            status: 'success',
            data: {
                attempts: attempts,
                proficiency: proficiency
            }
        });

    } catch (error) {
        console.error('Dashboard API error:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
});

// Notebook
app.post('/api/notebook', async (req, res) => {
    const { uid, qid, bookmarked } = req.body || {};
    if (!uid || !qid) {
        return res.status(400).json({ message: 'uid and qid are required.' });
    }

    try {
        if (bookmarked) {
            const { error } = await database
                .from('notebooks')
                .upsert({ uid, qid }, { onConflict: 'uid,qid' });
            if (error) throw error;
        } else {
            const { error } = await database
                .from('notebooks')
                .delete()
                .eq('uid', uid)
                .eq('qid', qid);
            if (error) throw error;
        }
        res.json({ status: 'success' });
    } catch (err) {
        console.error('Notebook toggle error:', err);
        res.status(500).json({ message: err.message || 'Failed to update notebook.' });
    }
});

app.get('/api/notebook/:uid', async (req, res) => {
    const { uid } = req.params;
    try {
        const { data, error } = await database
            .from('notebooks')
            .select('qid')
            .eq('uid', uid);
        if (error) throw error;
        res.json({ status: 'success', data: data.map(r => r.qid) });
    } catch (err) {
        console.error('Get notebook ids error:', err);
        res.status(500).json({ message: 'Failed to fetch notebook.' });
    }
});

app.get('/api/notebook/:uid/full', async (req, res) => {
    const { uid } = req.params;
    try {
        const { data, error } = await database
            .from('notebooks')
            .select('qid, created_at, questions(qid, topic, question_text, options, answer, explanation)')
            .eq('uid', uid)
            .order('created_at', { ascending: false });
        if (error) throw error;

        const items = (data || []).map(r => ({
            qid: r.qid,
            topic: r.questions?.topic,
            question_text: r.questions?.question_text,
            options: r.questions?.options,
            answer: r.questions?.answer,
            explanation: r.questions?.explanation,
            bookmarked_at: r.created_at
        }));
        res.json({ status: 'success', data: items });
    } catch (err) {
        console.error('Get notebook full error:', err);
        res.status(500).json({ message: 'Failed to fetch notebook.' });
    }
});

// Register for new user
app.post('/api/register', async (req, res) => {
    const { username, password, usertype } = req.body;
    if (!username || !password) {
        return res.status(400).json({ status: 'error', message: 'Username and password are required.' });
    }
    // Check if user already exists
    try {
        const { data: existingUser } = await database
            .from('users')
            .select('username')
            .eq('username', username)
            .single();
        if (existingUser) {
            return res.status(400).json({ status: 'error', message: 'Username already taken.' });
        }
        // Hash password
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        const { data: newUser, error } = await database
            .from('users')
            .insert([{ username, userpw: hashedPassword, usertype: usertype }])
            .select('uid, username, usertype')
            .single();

        if (error) throw error;

        res.json({
            status: 'success',
            message: 'Registration successful.',
            user: newUser
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ status: 'error', message: 'Internal server error.' });
    }
});

// User login
app.post('/api/login', async (req, res) => {
    const { username, password, usertype } = req.body;

    if (!username || !password) {
        return res.status(400).json({ status: 'error', message: 'Username and password are required.' });
    }

    try {
        const { data: user, error } = await database
            .from('users')
            .select('uid, username, userpw, usertype')
            .eq('username', username)
            .single();
        if (error || !user) {
            return res.status(401).json({ status: 'error', message: 'Invalid username or password.' });
        }

        const match = await bcrypt.compare(password, user.userpw);
        if (!match) {
            return res.status(401).json({ status: 'error', message: 'Invalid username or password.' });
        }

        // Return user info (excluding password)
        res.json({
            status: 'success',
            message: 'Login successful.',
            user: {
                uid: user.uid,
                username: user.username,
                usertype: user.usertype
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ status: 'error', message: 'Internal server error.' });
    }
});

if (require.main === module) {
    app.listen(3000, () => console.log('Server running on 3000'));
}
app.use((req, res) => res.status(404).json({ message: 'Not found' }));

module.exports = app;