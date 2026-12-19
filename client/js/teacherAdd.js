// ==========================================
// Teacher: Add New Practice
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

function createQuestionCard() {
    const idx = cardIndex++;
    const card = document.createElement('div');
    card.className = 'card question-edit-card';
    card.dataset.index = idx;

    card.innerHTML = `
        <div class="quiz-header">
            <span class="badge">Question ${idx + 1}</span>
            <button type="button" class="btn btn-secondary remove-card-btn" style="padding:0.25rem 0.75rem;font-size:0.8rem;">Remove</button>
        </div>

        <div class="form-group">
            <label>Question Text</label>
            <textarea class="q-text" rows="2" placeholder="Enter the question..."></textarea>
        </div>

        <div class="form-group">
            <label>Options</label>
            <div class="option-row">
                <span class="option-key">A</span>
                <input type="text" class="opt-input" data-key="A" placeholder="Option A">
            </div>
            <div class="option-row">
                <span class="option-key">B</span>
                <input type="text" class="opt-input" data-key="B" placeholder="Option B">
            </div>
            <div class="option-row">
                <span class="option-key">C</span>
                <input type="text" class="opt-input" data-key="C" placeholder="Option C">
            </div>
            <div class="option-row">
                <span class="option-key">D</span>
                <input type="text" class="opt-input" data-key="D" placeholder="Option D">
            </div>
        </div>

        <div class="form-group">
            <label>Correct Answer</label>
            <select class="answer-select">
                <option value="">-- Select --</option>
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
                <option value="D">D</option>
            </select>
        </div>

        <div class="form-group">
            <label>Explanation (optional)</label>
            <textarea class="q-explanation" rows="2" placeholder="Why is this the answer?"></textarea>
        </div>
    `;

    card.querySelector('.remove-card-btn').addEventListener('click', () => {
        card.remove();
        renumberCards();
    });

    cardsContainer.appendChild(card);
}

function renumberCards() {
    cardsContainer.querySelectorAll('.question-edit-card').forEach((card, i) => {
        card.querySelector('.badge').textContent = `Question ${i + 1}`;
    });
}

addCardBtn.addEventListener('click', createQuestionCard);

createQuestionCard();

function collectQuestions() {
    const cards = Array.from(cardsContainer.querySelectorAll('.question-edit-card'));
    if (cards.length === 0) throw new Error('Add at least one question.');

    const questions = [];
    cards.forEach((card, i) => {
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

        questions.push({ question_text, options, answer, explanation });
    });

    return questions;
}

confirmBtn.addEventListener('click', async () => {
    clearError();
    const topic = topicInput.value.trim();
    if (!topic) {
        showError('Topic is required.');
        return;
    }

    let questions;
    try {
        questions = collectQuestions();
    } catch (err) {
        showError(err.message);
        return;
    }

    confirmBtn.disabled = true;
    try {
        await api.saveQuestions(topic, questions);
        api.clearQuestionCache();
        window.location.href = 'teacherHome.html';
    } catch (err) {
        showError(err.message);
        confirmBtn.disabled = false;
    }
});