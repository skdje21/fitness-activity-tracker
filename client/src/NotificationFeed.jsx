import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import Icon from './components/Icon';
import Select from './components/Select';
import { ACTIVITY_TYPES } from './constants/activityTypes';
import { fetchActivityTypes } from './api';

const ICONS = {
    join: { name: 'check-circle', color: 'var(--primary)' },
    leave: { name: 'bell', color: 'var(--muted)' },
    activity: { name: 'activity', color: 'var(--primary)' },
    achievement: { name: 'trophy', color: '#fbbf24' },
};

// Достаём email из JWT-токена (payload — средняя часть, закодирована base64url)
function userFromToken(token) {
    try {
        return JSON.parse(atob(token.split('.')[1])).email || 'Пользователь';
    } catch {
        return 'Пользователь';
    }
}

export default function NotificationFeed({ token }) {
    const [connected, setConnected] = useState(false);
    const [authError, setAuthError] = useState(null);
    const [notes, setNotes] = useState([]);
    const [online, setOnline] = useState(0);
    const [steps, setSteps] = useState('');
    // Типы из справочника в БД; константа — запасной вариант
    const [types, setTypes] = useState(ACTIVITY_TYPES);
    const [type, setType] = useState(ACTIVITY_TYPES[0]);
    const socketRef = useRef(null);
    const feedRef = useRef(null);

    useEffect(() => {
        let alive = true;
        fetchActivityTypes()
            .then((r) => { if (alive && Array.isArray(r.data.data) && r.data.data.length) setTypes(r.data.data); })
            .catch(() => { /* оставляем запасной список */ });
        return () => { alive = false; };
    }, []);

    const user = token ? userFromToken(token) : '';

    // Подключаемся автоматически, передавая JWT-токен при handshake
    useEffect(() => {
        if (!token) return;

        // Адрес бэкенда берётся из переменной сборки, как и в остальном клиенте.
        // В dev это http://localhost:3000, на проде — адрес сервера на Render.
        const socket = io(import.meta.env.VITE_API_URL, { auth: { token } });
        socketRef.current = socket;

        socket.on('connect', () => { setConnected(true); setAuthError(null); });
        socket.on('disconnect', () => setConnected(false));
        socket.on('connect_error', (err) => setAuthError(err.message));

        socket.on('history', (list) => setNotes(list));
        socket.on('notification', (note) => setNotes(prev => [...prev, note]));
        socket.on('onlineCount', (n) => setOnline(n));

        return () => socket.disconnect();
    }, [token]);

    // Автопрокрутка ленты вниз при новом событии
    useEffect(() => {
        if (feedRef.current) feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }, [notes]);

    function sendActivity() {
        if (steps === '' || !socketRef.current) return;
        socketRef.current.emit('activity', { type, steps: Number(steps) });
        setSteps('');
    }


    return (
        <section className="card feed-card">
            {authError ? (
                <p className="auth-error">Не удалось подключиться к ленте: {authError}</p>
            ) : (
                <>
                    {/* Статус подключения */}
                    <div className="feed-status">
                        <span className={'conn-dot' + (connected ? ' online' : '')}></span>
                        <span>Вы вошли как <b>{user}</b></span>
                        <span className="feed-online">{connected ? `онлайн: ${online}` : 'подключение…'}</span>
                    </div>

                    {/* Отправка события */}
                    <div className="feed-send">
                        <div className="feed-send-row">
                            <div className="field">
                                <label>Тип активности</label>
                                <Select
                                    value={type}
                                    onChange={e => setType(e.target.value)}
                                    label="Тип активности"
                                    options={types}
                                />
                            </div>
                            <div className="field">
                                <label>Шаги</label>
                                <input type="number" min="0" placeholder="0" value={steps} onChange={e => setSteps(e.target.value)} />
                            </div>
                        </div>
                        <div className="feed-send-actions">
                            <button className="btn btn-primary" onClick={sendActivity} disabled={!connected}>Отправить активность</button>
                        </div>
                    </div>

                    {/* Лента событий */}
                    <div className="feed-list-head">События</div>
                    <div className="feed-list" ref={feedRef}>
                        {notes.length === 0 ? (
                            <p className="subtitle" style={{ padding: '8px 4px' }}>Событий пока нет. Они появятся здесь, как только кто-нибудь добавит активность.</p>
                        ) : (
                            notes.map((n, i) => (
                                <div key={n._id || i} className="feed-item">
                                    <span className="feed-item-icon" style={{ color: (ICONS[n.type] || {}).color || 'var(--muted)' }}>
                                        <Icon name={(ICONS[n.type] || {}).name || 'activity'} size={16} />
                                    </span>
                                    <span className="feed-item-text">{n.text}</span>
                                    <span className="feed-item-time">{new Date(n.createdAt).toLocaleTimeString('ru-RU')}</span>
                                </div>
                            ))
                        )}
                    </div>
                </>
            )}
        </section>
    );
}
