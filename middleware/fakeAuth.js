// Имитация авторизации с тремя ролями:
//   ?auth=admin — администратор, ?auth=1 — авторизованный пользователь, иначе — гость.
// Роль определяется для каждого запроса и передаётся в шаблоны через res.locals.
const USERS = {
    '1':     { name: 'Р. А. Рудковский', role: 'user' },
    'admin': { name: 'Администратор',    role: 'admin' },
};

const ROLE_TITLES = {
    guest: 'Гость',
    user:  'Пользователь',
    admin: 'Администратор',
};

function fakeAuth(req, res, next) {
    const key = (req.query.auth || '').toString();
    req.user = USERS[key] || { name: 'Гость', role: 'guest' };

    res.locals.user = req.user;
    res.locals.roleTitle = ROLE_TITLES[req.user.role];

    // Суффикс для ссылок, чтобы сохранять роль при переходах (у гостя — пустая строка)
    res.locals.authQuery = USERS[key] ? `?auth=${key}` : '';

    // Права доступа текущей роли — используются и в шаблонах, и в маршрутах
    res.locals.canEdit   = req.user.role === 'user' || req.user.role === 'admin';
    res.locals.canDelete = req.user.role === 'admin';

    next();
}

module.exports = fakeAuth;
