import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initialQuotes, tick } from '../data/quotes';
import { initialAccount } from '../data/mockData';
import { addAlert, buy, checkAlerts, money, restore, sell } from './trading';

const SAVED = 'co-trader-demo';
const TICK_MS = 3000;

// Everything the app remembers: the pretend market, your account and your price alerts.
// onMessage(text, type) is told how each order or alert went.
export default function useDemo(onMessage) {
    const [quotes, setQuotes] = useState(initialQuotes);
    const [account, setAccount] = useState(initialAccount);
    const [alerts, setAlerts] = useState([]);
    const [loaded, setLoaded] = useState(false);

    // Presses and ticks read the newest state from here, so two quick presses can't both spend the same cash.
    const now = useRef({ quotes, account, alerts });
    const set = useCallback((next) => {
        Object.assign(now.current, next);
        if (next.quotes) setQuotes(next.quotes);
        if (next.account) setAccount(next.account);
        if (next.alerts) setAlerts(next.alerts);
    }, []);

    useEffect(() => {
        AsyncStorage.getItem(SAVED)
            .then((saved) => {
                const found = saved && restore(saved, now.current.quotes);
                if (found) set(found);
            })
            .catch(() => {}) // Storage can be switched off in a browser. The demo still works, it just forgets.
            .finally(() => setLoaded(true));
    }, [set]);

    useEffect(() => {
        if (loaded) AsyncStorage.setItem(SAVED, JSON.stringify({ ...account, alerts })).catch(() => {});
    }, [loaded, account, alerts]);

    useEffect(() => {
        const timer = setInterval(() => {
            const next = tick(now.current.quotes);
            const { reached, waiting } = checkAlerts(now.current.alerts, next);
            set({ quotes: next, ...(reached.length > 0 && { alerts: waiting }) });
            if (reached.length > 0) {
                onMessage(reached.map((a) => `${a.ticker} is ${a.direction} ${money(a.target)}`).join(', '), 'info');
            }
        }, TICK_MS);
        return () => clearInterval(timer);
    }, [onMessage, set]);

    // Each of these returns whether it went through.
    const finish = useCallback((result) => {
        if (result.ok) set({ account: result.account ?? now.current.account, alerts: result.alerts ?? now.current.alerts });
        onMessage(result.message, result.ok ? 'success' : 'error');
        return result.ok;
    }, [onMessage, set]);

    return {
        quotes,
        account,
        alerts,
        buy: useCallback((ticker, shares) => finish(buy(now.current.account, now.current.quotes[ticker], shares)), [finish]),
        sell: useCallback((ticker, shares) => finish(sell(now.current.account, now.current.quotes[ticker], shares)), [finish]),
        addAlert: useCallback((ticker, target) => finish(addAlert(now.current.alerts, now.current.quotes[ticker], target)), [finish]),
        removeAlert: useCallback((id) => set({ alerts: now.current.alerts.filter((a) => a.id !== id) }), [set]),
        reset: useCallback(() => {
            set({ account: initialAccount, alerts: [] });
            onMessage('Back to the starting portfolio', 'info');
        }, [onMessage, set]),
    };
}
