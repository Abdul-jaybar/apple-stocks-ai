import test from 'node:test';
import assert from 'node:assert/strict';
import { change, chartPoints, initialQuotes, PERIODS, seeded, tick } from '../data/quotes.js';
import { initialAccount, newsItems, dips } from '../data/mockData.js';
import { analyse, dipRelevance, indicators, rsi } from '../logic/analysis.js';
import { addAlert, buy, checkAlerts, equity, profit, restore, sell, suggestedShares, summary } from '../logic/trading.js';

const quotes = initialQuotes();
const at = (ticker, price) => ({ ...quotes, [ticker]: { ...quotes[ticker], price } });
const held = (account, ticker) => account.holdings.find((h) => h.ticker === ticker);
const total = (account) => summary(account, quotes).total;

test('every screen gets the same prices on every launch', () => {
    assert.deepEqual(initialQuotes(), quotes);
    for (const q of Object.values(quotes)) {
        assert.equal(q.day.length, 90);
        assert.equal(q.day.at(-1), q.price);
        assert.ok(q.dayLow <= q.price && q.price <= q.dayHigh && q.closes.every((c) => c > 0), q.ticker);
        assert.equal(q.closes.at(-1), q.previousClose);
    }
    assert.ok(change(quotes.TSLA) > 0 && change(quotes.MSFT) < 0);
});

test('every period draws a line that ends at the current price', () => {
    for (const q of Object.values(quotes)) {
        for (const period of PERIODS) {
            const points = chartPoints(q, period);
            assert.ok(points.length > 1 && points.length <= 120);
            assert.equal(points.at(-1), q.price);
        }
    }
});

test('dip markers sit on falling parts of the Apple chart', () => {
    for (const { index } of dips.AAPL) assert.ok(quotes.AAPL.day[index] < quotes.AAPL.day[index - 3]);
});

test('buying uses that stock\'s own price and name', () => {
    const { ok, account } = buy({ cash: 1000, holdings: [] }, quotes.GOOGL, 2);
    assert.ok(ok);
    assert.deepEqual(held(account, 'GOOGL'), { ticker: 'GOOGL', shares: 2, avgCost: 141.8, position: 'long', since: 'Today' });
    assert.equal(account.cash, 716.4);
});

test('buying more averages the cost', () => {
    const start = { cash: 5000, holdings: [{ ticker: 'TSLA', shares: 10, avgCost: 200, position: 'long' }] };
    const { account } = buy(start, { ticker: 'TSLA', price: 300 }, 10);
    assert.equal(held(account, 'TSLA').avgCost, 250);
    assert.equal(held(account, 'TSLA').shares, 20);
});

test('orders that make no sense are refused and change nothing', () => {
    for (const shares of [0, -5, 1.5, NaN, Infinity]) {
        assert.equal(buy(initialAccount, quotes.AAPL, shares).ok, false);
        assert.equal(sell(initialAccount, quotes.AAPL, shares).ok, false);
    }
    assert.match(buy(initialAccount, quotes.AAPL, 5000).message, /Not enough cash/);
    assert.match(sell(initialAccount, quotes.AAPL, 26).message, /only have 25/);
    assert.match(sell(initialAccount, quotes.MSFT, 1).message, /don't hold/);
    assert.match(buy(initialAccount, quotes.TSLA, 1).message, /Cover your TSLA short/);
});

test('trading at the current price never changes what the portfolio is worth', () => {
    const start = total(initialAccount);
    for (const result of [buy(initialAccount, quotes.WS, 40), sell(initialAccount, quotes.AAPL, 10), sell(initialAccount, quotes.TSLA, 15)]) {
        assert.ok(result.ok);
        assert.ok(Math.abs(total(result.account) - start) < 0.5, result.message);
    }
});

test('a short gains when the price falls and loses when it rises', () => {
    const short = held(initialAccount, 'TSLA');
    assert.equal(profit(short, 200.5), 300);
    assert.equal(profit(short, 240.5), -300);
    assert.equal(equity(short, 220.5), 220.5 * 15);
    const { closed, message, account } = sell(initialAccount, { ticker: 'TSLA', price: 200.5 }, 15);
    assert.ok(closed);
    assert.match(message, /^Covered all 15 shares/);
    assert.equal(account.cash, 15420 + 220.5 * 15 + 300);
});

test('the suggested order is always affordable', () => {
    for (const ticker of Object.keys(quotes)) {
        for (const cash of [0, 50, 15420]) {
            const account = { ...initialAccount, cash };
            const shares = suggestedShares(account, quotes, ticker);
            assert.ok(shares * quotes[ticker].price <= cash);
            if (shares > 0 && ticker !== 'TSLA') assert.ok(buy(account, quotes[ticker], shares).ok);
        }
    }
});

test('alerts wait, then go off once', () => {
    const { alerts } = addAlert([], quotes.AAPL, quotes.AAPL.price - 5);
    assert.equal(alerts[0].direction, 'below');
    assert.equal(checkAlerts(alerts, quotes).waiting.length, 1);
    const hit = checkAlerts(alerts, at('AAPL', quotes.AAPL.price - 6));
    assert.equal(hit.reached.length, 1);
    assert.equal(hit.waiting.length, 0);
    assert.equal(addAlert(alerts, quotes.AAPL, quotes.AAPL.price - 5).ok, false);
    for (const bad of [0, -1, NaN, quotes.AAPL.price]) assert.equal(addAlert([], quotes.AAPL, bad).ok, false);
});

test('a saved portfolio comes back, and a broken one is ignored', () => {
    const alerts = addAlert([], quotes.WS, 20).alerts;
    assert.deepEqual(restore(JSON.stringify({ ...initialAccount, alerts }), quotes), { account: initialAccount, alerts });
    for (const bad of ['', '{', '{}', 'null', JSON.stringify({ cash: -1, holdings: [], alerts: [] }),
        JSON.stringify({ cash: 1, holdings: [{ ticker: 'GONE', shares: 1, avgCost: 1, position: 'long' }], alerts: [] })]) {
        assert.equal(restore(bad, quotes), null);
    }
});

test('RSI matches its limits', () => {
    const line = (step) => Array.from({ length: 20 }, (_, i) => 100 + i * step);
    assert.equal(rsi(line(1)), 100);
    assert.equal(rsi(line(-1)), 0);
    assert.equal(rsi(line(0)), 50);
});

test('the co-trader reads each stock\'s own numbers', () => {
    const texts = Object.values(quotes).map((q) => {
        const { bull, bear } = analyse(q, held(initialAccount, q.ticker), total(initialAccount));
        assert.equal(bull.confidence + bear.confidence, 100);
        return JSON.stringify([bull, bear]);
    });
    assert.equal(new Set(texts).size, texts.length);
    assert.doesNotMatch(texts.join(), /NaN|undefined|Infinity/);
});

test('a big position and a falling price both make the co-trader more careful', () => {
    const small = { ticker: 'WS', shares: 1, avgCost: 12, position: 'long' };
    const big = { ...small, shares: 5000 };
    assert.ok(analyse(quotes.WS, big, 80000).bear.confidence > analyse(quotes.WS, small, 80000).bear.confidence);
    const crash = at('WS', indicators(quotes.WS).average200 * 0.6).WS;
    assert.ok(analyse(crash, small, 80000).bear.confidence > analyse(quotes.WS, small, 80000).bear.confidence);
});

test('dips are explained with the shares you really have', () => {
    assert.match(dipRelevance(quotes.AAPL, held(initialAccount, 'AAPL')), /^You're 25 shares long at \$165\.20, up /);
    assert.match(dipRelevance(quotes.AAPL, undefined), /don't hold AAPL/);
});

test('the market moves a little at a time and does not wander off', () => {
    const random = seeded(1);
    let now = quotes;
    for (let i = 0; i < 20000; i++) {
        const next = tick(now, random);
        for (const [ticker, q] of Object.entries(next)) {
            assert.ok(Math.abs(q.price / now[ticker].price - 1) < 0.01);
            assert.ok(Math.abs(q.price / quotes[ticker].price - 1) < 0.15);
            assert.ok(q.dayLow <= q.price && q.price <= q.dayHigh);
        }
        now = next;
    }
    assert.equal(now.AAPL.day.length, 90);
});

test('every story is about a stock the app knows', () => {
    for (const item of newsItems) assert.ok(quotes[item.ticker]);
});
