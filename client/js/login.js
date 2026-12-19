// ==========================================
// Login Page Logic: User Auth
// ==========================================

const tabLogin = document.getElementById('tab-login');
const tabRegister = document.getElementById('tab-register');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const authError = document.getElementById('auth-error');

// Switch to Login Tab
tabLogin.addEventListener('click', () => {
    tabLogin.classList.add('active');
    tabRegister.classList.remove('active');
    loginForm.style.display = 'block';
    registerForm.style.display = 'none';
    authError.style.display = 'none';
});

// Switch to Register Tab
tabRegister.addEventListener('click', () => {
    tabRegister.classList.add('active');
    tabLogin.classList.remove('active');
    registerForm.style.display = 'block';
    loginForm.style.display = 'none';
    authError.style.display = 'none';
});

function showError(message) {
    authError.textContent = message;
    authError.style.display = 'block';
}

// Handle Registration
registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('register-username').value;
    const password = document.getElementById('register-password').value;
    const usertype = document.querySelector('input[name="usertype"]:checked')?.value || 'student';

    try {
        const res = await fetch('/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password, usertype })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message);
        
        // Automatically login
        const loginRes = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const loginData = await loginRes.json();
        if (!loginRes.ok) throw new Error(loginData.message);

        // Save user info and redirect to homepage
        localStorage.setItem('user', JSON.stringify(loginData.user));
        if (data.user.usertype !== 'teacher') {
            window.location.href = 'homepage.html';
        }
        else {
            window.location.href = 'teacherHome.html';
        }
    } catch (error) {
        showError(error.message);
    }
});

// Handle Login
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;

    try {
        const res = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message);
        localStorage.setItem('user', JSON.stringify(data.user));
        if (data.user.usertype !== 'teacher') {
            window.location.href = 'homepage.html';
        }
        else {
            window.location.href = 'teacherHome.html';
        }
    } catch (error) {
        showError(error.message);
    }
});