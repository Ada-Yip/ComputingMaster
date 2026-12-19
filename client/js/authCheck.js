// ==========================================
// Protection
// ==========================================

const HOME_BY_TYPE = {
    student: 'homepage.html',
    teacher: 'teacherHome.html'
};

function getCurrentUser() {
    try {
        const raw = localStorage.getItem('user');
        return raw ? JSON.parse(raw) : null;
    } catch (e) {
        return null;
    }
}

function redirect(page) {
    window.location.replace(page);
    return null;
}

function checkUser(allowedTypes = ['student', 'teacher']) {
    const user = getCurrentUser();
    if (!user) {
        return redirect('index.html');
    }
    if (!['student', 'teacher'].includes(user.usertype)) {
        return redirect('index.html');
    }
    if (!allowedTypes.includes(user.usertype)) {
        return redirect(HOME_BY_TYPE[user.usertype] || 'index.html');
    }
    return user;
}

function logout() {
    localStorage.removeItem('user');
    window.location.replace('index.html');
}

(function () {
    const path = window.location.pathname;
    const isAuthPage = path.endsWith('index.html') || path.endsWith('/');
    if (!isAuthPage) {
        checkUser();
    }
})();