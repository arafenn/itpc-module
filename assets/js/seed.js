// Начальное состояние портала: заявок нет, первая получит номер ITPC-1001.
export const DEMO_CLIENT = 'ТОО «Каспий Логистик»';
export const DEMO_START = () => new Date(2026, 11, 14, 9, 0);
export const emptyData = () => ({ reqs: [], log: [], arch: [], tickets: [0, 0], seq: 1001 });
