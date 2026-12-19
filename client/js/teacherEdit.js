// ==========================================
// Teacher: Edit Existing Practice
// ==========================================

const user = checkUser(['teacher']);
if (!user) throw new Error('Not authorized');

const cardsContainer = document.getElementById('question-cards');
const addCardBtn = document.getElementById('add-card-btn');
const confirmBtn = document.getElementById('confirm-btn');
const formError = document.getElementById('form-error');
const topicInput = document.getElementById('topic-input');

let cardIndex = 0;

function showError(msg) {
    formError.textContent = msg;
    formError.style.display = 'block';
}

function clearError() {
    formError.style.display = 'none';
    formError.textContent = '';
}

function createQuestionCard(data = null) {
    const idx = cardIndex++;
    const card = document.createElement('div');
    card.className = 'card question-edit-card';
    card.dataset.index = idx;
    if (data?.qid) card.dataset.qid = data.qid;

    const opts = data?.options && typeof data.options === 'string'
        ? JSON.parse(data.options)
        : (data?.options || {});

    card.innerHTML = `
        <div class="quiz-header">
            <span class="badge">Question ${idx + 1}</span>
            <button type="button" class="btn btn-secondary remove-card-btn" style="padding:0.25rem 0.75rem;font-size:0.8rem;">Remove</button>
        </div>
        ${data?.qid ? `<input type="hidden" class="qid" value="${data.qid}">` : ''}

        <div class="form-group">
            <label>Question Text</label>
            <textarea class="q-text" rows="2" placeholder="Enter the question...">${data?.question_text || ''}</textarea>
        </div>

        <div class="form-group">
            <label>Options</label>
            ${['A', 'B', 'C', 'D'].map(k => `
                <div class="option-row">
                    <span class="option-key">${k}</span>
                    <input type="text" class="opt-input" data-key="${k}" placeholder="Option ${k}" value="${(opts[k] || '').replace(/"/g, '&quot;')}">
                </div>
            `).join('')}
        </div>

        <div class="form-group">
            <label>Correct Answer</label>
            <select class="answer-select">
                <option value="">-- Select --</option>
                ${['A', 'B', 'C', 'D'].map(k => `<option value="${k}" ${data?.answer === k ? 'selected' : ''}>${k}</option>`).join('')}
            </select>
        </div>

        <div class="form-group">
            <label>Explanation (optional)</label>
            <textarea class="q-explanation" rows="2" placeholder="Why is this the answer?">${data?.explanation || ''}</textarea>
        </div>
    `;

    card.querySelector('.remove-card-btn').addEventListener('click', () => {
        if (card.dataset.qid) {
            card.dataset.deleted = '1';
            card.style.opacity = '0.5';
            const btn = card.querySelector('.remove-card-btn');
            btn.disabled = true;
            btn.textContent = 'Will be deleted';
        } else {
            card.remove();
            renumberCards();
        }
    });

    cardsContainer.appendChild(card);
    return card;
}

function renumberCards() {
    cardsContainer.querySelectorAll('.question-edit-card').forEach((card, i) => {
        card.querySelector('.badge').textContent = `Question ${i + 1}`;
    });
}

function collectQuestions() {
    const cards = Array.from(cardsContainer.querySelectorAll('.question-edit-card'));
    const active = cards.filter(c => c.dataset.deleted !== '1');
    if (active.length === 0) throw new Error('At least one question is required.');

    const questions = [];
    const deletedQids = [];

    cards.forEach(c => {
        if (c.dataset.deleted === '1' && c.dataset.qid) {
            deletedQids.push(Number(c.dataset.qid));
        }
    });

    active.forEach((card, i) => {
        const qid = card.dataset.qid ? Number(card.dataset.qid) : null;
        const question_text = card.querySelector('.q-text').value.trim();
        const answer = card.querySelector('.answer-select').value;
        const explanation = card.querySelector('.q-explanation').value.trim();

        const options = {};
        card.querySelectorAll('.opt-input').forEach(inp => {
            options[inp.dataset.key] = inp.value.trim();
        });

        if (!question_text) throw new Error(`Question ${i + 1}: question text is required.`);
        for (const k of ['A', 'B', 'C', 'D']) {
            if (!options[k]) throw new Error(`Question ${i + 1}: option ${k} is required.`);
        }
        if (!answer) throw new Error(`Question ${i + 1}: select the correct answer.`);

        questions.push({ qid, question_text, options, answer, explanation });
    });

    return { questions, deletedQids };
}

addCardBtn.addEventListener('click', () => createQuestionCard());

async function init() {
    const params = new URLSearchParams(window.location.search);
    const topic = params.get('topic');

    if (!topic) {
        showError('No topic specified.');
        return;
    }
    topicInput.value = topic;

    try {
        const res = await api.getQuestions(topic);
        const qs = res.data || [];
        if (qs.length === 0) {
            showError('No questions found for this topic.');
            return;
        }
        qs.forEach(q => createQuestionCard(q));
    } catch (err) {
        showError(err.message);
    }
}

confirmBtn.addEventListener('click', async () => {
    clearError();
    const newTopic = topicInput.value.trim();
    if (!newTopic) {
        showError('Topic is required.');
        return;
    }

    let questions, deletedQids;
    try {
        ({ questions, deletedQids } = collectQuestions());
    } catch (err) {
        showError(err.message);
        return;
    }

    confirmBtn.disabled = true;
    try {
        await api.saveQuestions(newTopic, questions, deletedQids);
        api.clearQuestionCache();
        window.location.href = 'teacherHome.html';
    } catch (err) {
        showError(err.message);
        confirmBtn.disabled = false;
    }
});

init();