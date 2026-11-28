import { useState, useEffect } from 'react';
import NotificationFeed from '../NotificationFeed';
import { fetchLeaderboard } from '../api';
import Icon from '../components/Icon';
import { ACH_ICONS } from './DashboardPage';

const PERIODS = [
    { key: 'week', label: 'Неделя' },
    { key: 'month', label: 'Месяц' },
    { key: 'all', label: 'Всё время' },
];

const MEDAL_COLORS = ['#E8B341', '#C6CAD2', '#C98A5A'];

function nf(n) { return Number(n || 0).toLocaleString('ru-RU'); }

function maskEmail(email) {
    const [name, domain] = email.split('@');
    if (!domain) return email;
    const visible = name.slice(0, 3);
    return `${visible}***@${domain}`;
}

export default function FeedPage({ token }) {
    const [period, setPeriod] = useState('week');
    const [board, setBoard] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);
        fetchLeaderboard(period)
            .then(r => setBoard(r.data.data || r.data || []))
            .catch(() => setBoard([]))
            .finally(() => setLoading(false));
    }, [period]);

    // Determine current user id from token
    let myId = null;
    try {
        myId = JSON.parse(atob(token.split('.')[1])).id;
    } catch { /* ignore */ }

    return (
        <>
            <section className="page-head">
                <div>
                    <h2 className="page-title">Лента активности</h2>
                    <p className="subtitle">События пользователей в реальном времени</p>
                </div>
            </section>

            <NotificationFeed token={token} />

            {/* Лидерборд */}
            <section className="card">
                <div className="card-head">
                    <h3>Рейтинг пользователей</h3>
                    <div className="range-btns">
                        {PERIODS.map(p => (
                            <button key={p.key} className={'range-btn' + (period === p.key ? ' active' : '')} onClick={() => setPeriod(p.key)}>{p.label}</button>
                        ))}
                    </div>
                </div>

                {loading ? (
                    <p className="subtitle">Загрузка…</p>
                ) : board.length === 0 ? (
                    <p className="subtitle">За этот период никто не тренировался. Выберите период подлиннее или добавьте активность.</p>
                ) : (
                    <div className="leaderboard">
                        {board.map((row, i) => {
                            const isMe = row.id === myId;
                            return (
                                <div key={row.id} className={'lb-row' + (isMe ? ' lb-me' : '')}>
                                    <span className="lb-rank">
                                        {i < 3
                                            ? <Icon name="award" size={20} style={{ color: MEDAL_COLORS[i] }} />
                                            : `#${i + 1}`}
                                    </span>
                                    <span className="lb-user">
                                        {row.name || maskEmail(row.email)}
                                        {row.featuredAchievement && ACH_ICONS[row.featuredAchievement] && (
                                            <span className="lb-badge" title="Избранное достижение">
                                                <Icon name={ACH_ICONS[row.featuredAchievement]} size={15} />
                                            </span>
                                        )}
                                        {isMe && <span className="lb-you">вы</span>}
                                    </span>
                                    <div className="lb-stats">
                                        <span className="lb-stat"><Icon name="footprints" size={14} /> {nf(row.totalSteps)}</span>
                                        <span className="lb-stat"><Icon name="flame" size={14} /> {nf(row.totalCalories)}</span>
                                        <span className="lb-stat"><Icon name="calendar" size={14} /> {row.activeDays} дн.</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>
        </>
    );
}
