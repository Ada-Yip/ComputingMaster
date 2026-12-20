// ==========================================
// API control
// ==========================================

const _questionCache = new Map();
const CACHE_PREFIX = 'questions_cache:';
const CACHE_TTL = 60_000;

const api = {
    async getQuestions(topic = null) {
        const key = topic || '__all__';
        const storageKey = CACHE_PREFIX + key;
        let cached = null;
        const raw = sessionStorage.getItem(storageKey);
        if (raw) {
            try {
                const parsed = JSON.parse(raw);
                if (Date.now() - parsed.ts < CACHE_TTL) {
                    console.log(`[cache] HIT(session, no request) ${key}`);
                    return { status: 'success', data: parsed.data };
                }
                cached = parsed;
            } catch {}
        }

        const url = `/api/questions${topic ? `?topic=${encodeURIComponent(topic)}` : ''}`;
        const headers = {};
        if (cached?.etag) headers['If-None-Match'] = cached.etag;

        const t0 = performance.now();
        const res = await fetch(url, { headers });
        console.log(`[cache] response ${res.status} in ${(performance.now() - t0).toFixed(0)}ms`);

        if (res.status === 304 && cached) {
            sessionStorage.setItem(storageKey, JSON.stringify({
                ...cached, ts: Date.now()
            }));
            return { status: 'success', data: cached.data };
        }
        if (!res.ok) throw new Error('Failed to fetch questions');
        const json = await res.json();
        sessionStorage.setItem(storageKey, JSON.stringify({
            data: json.data,
            etag: res.headers.get('ETag'),
            ts: Date.now()
        }));
        return json;
    },

    clearQuestionCache() {
        Object.keys(sessionStorage).forEach(k => {
            if (k.startsWith(CACHE_PREFIX)) sessionStorage.removeItem(k);
        });
    },

    async submitAttempt(uid, answers) {
        const res = await fetch(`/api/attempts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ uid, answers })
        });
        if (!res.ok) throw new Error('Failed to submit attempt');
        return res.json();
    },

    async saveQuestions(topic, questions, deletedQids = []) {
        const res = await fetch('/api/teacher/questions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ topic, questions, deletedQids })
        });
        let data = {};
        try { data = await res.json(); } catch {}
        if (!res.ok) throw new Error(data.message || 'Failed to save questions');
        return data;
    },

    async toggleNotebook(uid, qid, bookmarked) {
        const res = await fetch('/api/notebook', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ uid, qid, bookmarked })
        });
        let data = {};
        try { data = await res.json(); } catch {}
        if (!res.ok) throw new Error(data.message || 'Failed to update notebook');
        return data;
    },

    async getNotebookIds(uid) {
        const res = await fetch(`/api/notebook/${uid}`);
        if (!res.ok) throw new Error('Failed to fetch notebook');
        const json = await res.json();
        return json.data || [];
    },

    async getNotebookFull(uid) {
        const res = await fetch(`/api/notebook/${uid}/full`);
        if (!res.ok) throw new Error('Failed to fetch notebook');
        const json = await res.json();
        return json.data || [];
    },
    
    async getCurrentUser() {
        const userStr = localStorage.getItem('user');
        return userStr ? JSON.parse(userStr) : null;
    }
};