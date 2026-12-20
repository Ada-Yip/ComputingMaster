// ==========================================
// Notebook Page Logic
// ==========================================

const user = checkUser(['student']);
if (!user) throw new Error('Not authorized');

const loadingEl = document.getElementById('loading');
const listEl = document.getElementById('notebook-list');

async function init() {
    try {
        const items = await api.getNotebookFull(user.uid);
        loadingEl.style.display = 'none';
        if (items.length === 0) {
            listEl.innerHTML = '<div class="card"><p>You haven\'t starred any questions yet.</p></div>';
            return;
        }
        listEl.innerHTML = '';
        items.forEach(item => listEl.appendChild(renderItem(item)));
    } catch (err) {
        console.error(err);
        loadingEl.innerHTML = `<p style="color: red;">Error: ${err.message}</p>`;
    }
}

function getAnswerText(item) {
    let opts = item.options;
    if (typeof opts === 'string') {
        try { opts = JSON.parse(opts); } catch { opts = {}; }
    }
    if (opts && item.answer && opts[item.answer] != null) {
        return opts[item.answer];
    }
    return item.answer || '';
}

function renderItem(item) {
    const card = document.createElement('div');
    card.className = 'card notebook-item';

    card.innerHTML = `
        <div class="quiz-header">
            <span class="badge">${item.topic || 'Question'}</span>
            <button type="button" class="star-btn active" title="Remove from notebook">★</button>
        </div>
        <p class="notebook-question">${escapeHtml(item.question_text || '')}</p>
        <p class="notebook-answer"><strong>Correct Answer:</strong> ${escapeHtml(getAnswerText(item))}</p>
        <p class="notebook-explanation"><strong>Explanation:</strong> ${escapeHtml(item.explanation || '')}</p>
    `;

    card.querySelector('.star-btn').addEventListener('click', async () => {
        try {
            await api.toggleNotebook(user.uid, item.qid, false);
            card.remove();
            if (listEl.children.length === 0) {
                listEl.innerHTML = '<div class="card"><p>You haven\'t starred any questions yet.</p></div>';
            }
        } catch (err) {
            alert('Failed to remove: ' + err.message);
        }
    });
    return card;
}

function escapeHtml(s) {
    return s.replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
}

init();