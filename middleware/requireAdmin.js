// Доступ только для администратора.
// Гостя отправляем на страницу входа, вошедшему пользователю — явный отказ 403:
// он уже авторизован, поэтому повторный вход проблему не решит.
function requireAdmin(req, res, next) {
    if (req.user.role === 'admin') return next();

    if (req.user.role === 'guest') {
        return res.redirect('/login');
    }
    return res.status(403).render('403', {
        title: 'Недостаточно прав',
        message: 'Удаление записей доступно только администратору.',
    });
}

module.exports = requireAdmin;
