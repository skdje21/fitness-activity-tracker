const express = require('express');
const { QueryTypes } = require('sequelize');
const { sequelize, User, Activity } = require('../models');
const UserProfile = require('../models/UserProfile');
const WeightEntry = require('../models/WeightEntry');
const Achievement = require('../models/Achievement');
const { enrich: enrichAchievements } = require('../services/achievementCatalog');
const DailyStat = require('../models/DailyStat');
const AdminLog = require('../models/AdminLog');
const { cacheDel } = require('../db/redis');

const router = express.Router();

function logAdmin(req, entry) {
    AdminLog.create({
        adminId: String(req.user.id),
        adminEmail: req.user.email || '',
        ...entry,
    }).catch(() => { });
}

function csvCell(value) {
    const s = String(value ?? '');
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function sendCsv(res, filename, header, rows) {
    const body = [header.join(';'), ...rows.map((r) => r.map(csvCell).join(';'))].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send('﻿' + body);
}

function ymd(value) {
    if (!value) return '';
    const d = new Date(value);
    if (isNaN(d)) return '';
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const USER_SORTS = {
    createdAt: 'u."createdAt" DESC',
    activity: '"activityCount" DESC',
    steps: '"totalSteps" DESC',
    name: 'u.name ASC NULLS LAST',
};

function intParam(value, def, min, max) {
    const n = parseInt(value, 10);
    if (!Number.isFinite(n)) return def;
    return Math.min(max, Math.max(min, n));
}

router.get('/overview', async (req, res, next) => {
    try {
        const [kpi] = await sequelize.query(`
            SELECT
                (SELECT COUNT(*)::int FROM "Users")                                            AS "totalUsers",
                (SELECT COUNT(*)::int FROM "Users" WHERE "isBlocked" = true)                   AS "blockedUsers",
                (SELECT COUNT(*)::int FROM "Users" WHERE role = 'admin')                       AS "admins",
                (SELECT COUNT(*)::int FROM "Users" WHERE "createdAt" >= NOW() - INTERVAL '7 days') AS "newUsers7d",
                (SELECT COUNT(DISTINCT "userId")::int FROM "Activities"
                   WHERE "date" >= NOW() - INTERVAL '7 days')                                  AS "activeUsers7d",
                (SELECT COUNT(*)::int FROM "Activities")                                       AS "totalActivities",
                (SELECT COALESCE(SUM(steps), 0)::int FROM "Activities")                        AS "totalSteps",
                (SELECT COALESCE(SUM(calories), 0)::int FROM "Activities")                     AS "totalCalories"
        `, { type: QueryTypes.SELECT });

        const registrations = await sequelize.query(`
            SELECT to_char(d.day, 'YYYY-MM-DD') AS date,
                   COUNT(u.id)::int             AS count
            FROM generate_series(
                     (CURRENT_DATE - INTERVAL '29 days')::date,
                     CURRENT_DATE::date,
                     INTERVAL '1 day'
                 ) AS d(day)
            LEFT JOIN "Users" u ON u."createdAt"::date = d.day
            GROUP BY d.day
            ORDER BY d.day
        `, { type: QueryTypes.SELECT });

        const byType = await sequelize.query(`
            SELECT COALESCE(NULLIF(type, ''), 'Без типа') AS type,
                   COALESCE(SUM(steps), 0)::int           AS "totalSteps"
            FROM "Activities"
            GROUP BY COALESCE(NULLIF(type, ''), 'Без типа')
            HAVING COALESCE(SUM(steps), 0) > 0
            ORDER BY "totalSteps" DESC
            LIMIT 6
        `, { type: QueryTypes.SELECT });

        res.json({ data: { kpi, registrations, byType } });
    } catch (err) {
        next(err);
    }
});

router.get('/users', async (req, res, next) => {
    try {
        const page = intParam(req.query.page, 1, 1, 100000);
        const limit = intParam(req.query.limit, 20, 1, 100);
        const offset = (page - 1) * limit;
        const search = (req.query.search || '').trim();
        const orderBy = USER_SORTS[req.query.sort] || USER_SORTS.createdAt;

        const where = search ? `WHERE (u.email ILIKE :like OR COALESCE(u.name, '') ILIKE :like)` : '';
        const replacements = { limit, offset, ...(search ? { like: `%${search}%` } : {}) };

        const rows = await sequelize.query(`
            SELECT u.id, u.email, u.name, u.role, u."isBlocked", u."createdAt",
                   u."failedLoginAttempts", u."lockUntil",
                   COUNT(a.id)::int                   AS "activityCount",
                   COALESCE(SUM(a.steps), 0)::int     AS "totalSteps",
                   MAX(a."date")                      AS "lastActivity"
            FROM "Users" u
            LEFT JOIN "Activities" a ON a."userId" = u.id
            ${where}
            GROUP BY u.id
            ORDER BY ${orderBy}
            LIMIT :limit OFFSET :offset
        `, { type: QueryTypes.SELECT, replacements });

        const [{ total }] = await sequelize.query(`
            SELECT COUNT(*)::int AS total FROM "Users" u ${where}
        `, { type: QueryTypes.SELECT, replacements });

        res.json({ data: rows, total, page, limit });
    } catch (err) {
        next(err);
    }
});

router.get('/users/export', async (req, res, next) => {
    try {
        const search = (req.query.search || '').trim();
        const where = search ? `WHERE (u.email ILIKE :like OR COALESCE(u.name, '') ILIKE :like)` : '';
        const replacements = search ? { like: `%${search}%` } : {};

        const rows = await sequelize.query(`
            SELECT u.id, u.email, u.name, u.role, u."isBlocked", u."createdAt",
                   COUNT(a.id)::int               AS "activityCount",
                   COALESCE(SUM(a.steps), 0)::int AS "totalSteps"
            FROM "Users" u
            LEFT JOIN "Activities" a ON a."userId" = u.id
            ${where}
            GROUP BY u.id
            ORDER BY u."createdAt" DESC
        `, { type: QueryTypes.SELECT, replacements });

        const header = ['ID', 'Email', 'Имя', 'Роль', 'Статус', 'Активности', 'Шаги', 'Регистрация'];
        const data = rows.map((u) => [
            u.id, u.email, u.name || '', u.role,
            u.isBlocked ? 'заблокирован' : 'активен',
            u.activityCount, u.totalSteps, ymd(u.createdAt),
        ]);
        sendCsv(res, 'users.csv', header, data);
    } catch (err) {
        next(err);
    }
});

router.get('/users/:id', async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const user = await User.findByPk(id, {
            attributes: { exclude: ['passwordHash'] },
        });
        if (!user) return res.status(404).json({ error: 'Пользователь не найден' });

        const uid = String(id);
        const activities = await Activity.findAll({
            where: { userId: id },
            order: [['date', 'DESC']],
            limit: 10,
        });

        const [totals] = await sequelize.query(`
            SELECT COUNT(*)::int                       AS "activityCount",
                   COALESCE(SUM(steps), 0)::int        AS "totalSteps",
                   COALESCE(SUM(calories), 0)::int     AS "totalCalories",
                   COUNT(DISTINCT DATE("date"))::int   AS "activeDays"
            FROM "Activities" WHERE "userId" = :id
        `, { type: QueryTypes.SELECT, replacements: { id } });

        let profile = null, achievements = [], weights = [];
        try {
            profile = await UserProfile.findOne({ userId: uid }).lean();
            const earned = await Achievement.find({ userId: uid }).lean();
            achievements = await enrichAchievements(earned);
            weights = await WeightEntry.find({ userId: uid }).sort({ date: -1 }).limit(30).lean();
        } catch { }

        res.json({
            data: {
                user,
                totals,
                activities,
                goals: profile ? profile.goals : null,
                profile: profile ? profile.profile : null,
                achievements,
                weights: weights.reverse(),
            },
        });
    } catch (err) {
        next(err);
    }
});

router.patch('/users/:id/block', async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (id === req.user.id) {
            return res.status(400).json({ error: 'Нельзя заблокировать самого себя' });
        }
        const user = await User.findByPk(id);
        if (!user) return res.status(404).json({ error: 'Пользователь не найден' });

        const isBlocked = Boolean(req.body.isBlocked);
        await user.update({ isBlocked });

        logAdmin(req, {
            action: isBlocked ? 'block' : 'unblock',
            targetType: 'user',
            targetId: String(user.id),
            targetLabel: user.email,
        });

        res.json({ data: { id: user.id, isBlocked: user.isBlocked } });
    } catch (err) {
        next(err);
    }
});

router.patch('/users/:id/role', async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const role = req.body.role;
        if (role !== 'user' && role !== 'admin') {
            return res.status(400).json({ error: 'Роль должна быть "user" или "admin"' });
        }
        if (id === req.user.id && role !== 'admin') {
            return res.status(400).json({ error: 'Нельзя снять роль администратора с самого себя' });
        }
        const user = await User.findByPk(id);
        if (!user) return res.status(404).json({ error: 'Пользователь не найден' });

        const prevRole = user.role;
        await user.update({ role });

        logAdmin(req, {
            action: 'role',
            targetType: 'user',
            targetId: String(user.id),
            targetLabel: user.email,
            details: `${prevRole} → ${role}`,
        });

        res.json({ data: { id: user.id, role: user.role } });
    } catch (err) {
        next(err);
    }
});

router.post('/users/:id/unlock', async (req, res, next) => {
    try {
        const user = await User.findByPk(Number(req.params.id));
        if (!user) return res.status(404).json({ error: 'Пользователь не найден' });

        await user.update({ failedLoginAttempts: 0, lockUntil: null });

        logAdmin(req, {
            action: 'unlock',
            targetType: 'user',
            targetId: String(user.id),
            targetLabel: user.email,
        });

        res.json({ data: { id: user.id, message: 'Блокировка входа снята' } });
    } catch (err) {
        next(err);
    }
});

router.delete('/users/:id', async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (id === req.user.id) {
            return res.status(400).json({ error: 'Нельзя удалить собственный аккаунт' });
        }
        const user = await User.findByPk(id);
        if (!user) return res.status(404).json({ error: 'Пользователь не найден' });

        const deletedEmail = user.email;
        await Activity.destroy({ where: { userId: id } });

        const uid = String(id);
        try {
            await Promise.all([
                UserProfile.deleteMany({ userId: uid }),
                WeightEntry.deleteMany({ userId: uid }),
                Achievement.deleteMany({ userId: uid }),
                DailyStat.deleteMany({ userId: uid }),
            ]);
        } catch { }

        await user.destroy();
        await cacheDel('leaderboard:*');

        logAdmin(req, {
            action: 'delete_user',
            targetType: 'user',
            targetId: String(id),
            targetLabel: deletedEmail,
        });

        res.json({ data: { id, message: 'Пользователь и его данные удалены' } });
    } catch (err) {
        next(err);
    }
});

router.get('/activities', async (req, res, next) => {
    try {
        const page = intParam(req.query.page, 1, 1, 100000);
        const limit = intParam(req.query.limit, 20, 1, 100);
        const offset = (page - 1) * limit;

        const conditions = [];
        const replacements = { limit, offset };

        if (req.query.userId) {
            conditions.push('a."userId" = :userId');
            replacements.userId = Number(req.query.userId);
        }
        if (req.query.type) {
            conditions.push('a.type ILIKE :type');
            replacements.type = `%${String(req.query.type).trim()}%`;
        }
        if (req.query.from) {
            conditions.push('a."date" >= :from');
            replacements.from = req.query.from;
        }
        if (req.query.to) {
            conditions.push('a."date" <= :to');
            replacements.to = req.query.to;
        }
        if (req.query.minSteps) {
            conditions.push('a.steps >= :minSteps');
            replacements.minSteps = intParam(req.query.minSteps, 0, 0, 10000000);
        }

        const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

        const rows = await sequelize.query(`
            SELECT a.id, a."date", a.type, a.steps, a.calories, a.duration,
                   u.id AS "userId", u.email, u.name
            FROM "Activities" a
            JOIN "Users" u ON u.id = a."userId"
            ${where}
            ORDER BY a."date" DESC, a.id DESC
            LIMIT :limit OFFSET :offset
        `, { type: QueryTypes.SELECT, replacements });

        const [{ total }] = await sequelize.query(`
            SELECT COUNT(*)::int AS total
            FROM "Activities" a JOIN "Users" u ON u.id = a."userId" ${where}
        `, { type: QueryTypes.SELECT, replacements });

        res.json({ data: rows, total, page, limit });
    } catch (err) {
        next(err);
    }
});

router.delete('/activities/:id', async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const activity = await Activity.findByPk(id);
        if (!activity) return res.status(404).json({ error: 'Активность не найдена' });

        await activity.destroy();
        await cacheDel('leaderboard:*');

        logAdmin(req, {
            action: 'delete_activity',
            targetType: 'activity',
            targetId: String(id),
            targetLabel: `${activity.type || 'без типа'}, ${activity.steps || 0} шаг.`,
            details: `userId=${activity.userId}`,
        });

        res.json({ data: { message: 'Активность удалена' } });
    } catch (err) {
        next(err);
    }
});

router.get('/logs', async (req, res, next) => {
    try {
        const page = intParam(req.query.page, 1, 1, 100000);
        const limit = intParam(req.query.limit, 20, 1, 100);
        const skip = (page - 1) * limit;

        const [rows, total] = await Promise.all([
            AdminLog.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
            AdminLog.countDocuments(),
        ]);

        res.json({ data: rows, total, page, limit });
    } catch (err) {
        res.json({ data: [], total: 0, page: 1, limit: 20 });
    }
});

router.get('/activities/export', async (req, res, next) => {
    try {
        const conditions = [];
        const replacements = {};

        if (req.query.userId) {
            conditions.push('a."userId" = :userId');
            replacements.userId = Number(req.query.userId);
        }
        if (req.query.type) {
            conditions.push('a.type ILIKE :type');
            replacements.type = `%${String(req.query.type).trim()}%`;
        }
        if (req.query.from) {
            conditions.push('a."date" >= :from');
            replacements.from = req.query.from;
        }
        if (req.query.to) {
            conditions.push('a."date" <= :to');
            replacements.to = req.query.to;
        }
        if (req.query.minSteps) {
            conditions.push('a.steps >= :minSteps');
            replacements.minSteps = intParam(req.query.minSteps, 0, 0, 10000000);
        }
        const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

        const rows = await sequelize.query(`
            SELECT a.id, a."date", a.type, a.steps, a.calories, a.duration,
                   u.email, u.name
            FROM "Activities" a
            JOIN "Users" u ON u.id = a."userId"
            ${where}
            ORDER BY a."date" DESC, a.id DESC
        `, { type: QueryTypes.SELECT, replacements });

        const header = ['ID', 'Дата', 'Email', 'Имя', 'Тип', 'Шаги', 'Калории', 'Длительность (мин)'];
        const data = rows.map((a) => [
            a.id, ymd(a.date), a.email, a.name || '',
            a.type || '', a.steps || 0, a.calories || 0, a.duration || 0,
        ]);
        sendCsv(res, 'activities.csv', header, data);
    } catch (err) {
        next(err);
    }
});

module.exports = router;
