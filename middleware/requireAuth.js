// Доступ только для вошедших (пользователь или администратор).
// Гость перенаправляется на страницу входа.
function requireAuth(req, res, next) {
    if (req.user.role !== 'user' && req.user.role !== 'admin') {
        return res.redirect('/login');
    }
    next();
}

module.exports = requireAuth;
