// The co-trader. It reads a stock's own numbers with fixed rules and says which ones point up
// and which point down. There is no language model behind it.

import { equity, money, profit, costBasis } from './trading.js';

const average = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const percent = (n, digits = 0) => `${(n * 100).toFixed(digits)}%`;

// Relative strength index over the last 14 closes (Wilder's formula with a plain average).
export function rsi(closes, days = 14) {
    const recent = closes.slice(-days - 1);
    let up = 0;
    let down = 0;
    for (let i = 1; i < recent.length; i++) {
        const move = recent[i] - recent[i - 1];
        if (move > 0) up += move;
        else down -= move;
    }
    if (up + down === 0) return 50;
    return (100 * up) / (up + down);
}

export function indicators(quote) {
    const closes = [...quote.closes, quote.price];
    const year = closes.slice(-252);
    return {
        rsi: Math.round(rsi(closes)),
        average200: average(closes.slice(-200)),
        high52: Math.max(...year, quote.dayHigh),
        low52: Math.min(...year, quote.dayLow),
    };
}

// holding may be missing. total is the value of the whole portfolio.
export function analyse(quote, holding, total) {
    const { rsi: strength, average200, high52 } = indicators(quote);
    const today = quote.price / quote.previousClose - 1;
    const bull = [];
    const bear = [];
    const add = (list, weight, label, detail) => list.push({ weight, label, detail });

    if (strength <= 35) add(bull, 2, 'RSI', `RSI is ${strength}, which is low. Selling may be overdone.`);
    else if (strength >= 65) add(bear, 2, 'RSI', `RSI is ${strength}, which is high. Buying may be overdone.`);

    const gap = quote.price / average200 - 1;
    add(gap >= 0 ? bull : bear, 2, 'Trend', `${percent(Math.abs(gap), 1)} ${gap >= 0 ? 'above' : 'below'} its 200-day average of ${money(average200)}.`);

    if (quote.pe) {
        const cheap = quote.pe < quote.peAverage;
        add(cheap ? bull : bear, 1, 'Valuation', `P/E of ${quote.pe} against a 6-month average of ${quote.peAverage}.`);
    } else {
        add(bear, 1, 'Valuation', 'No profit yet, so there is no P/E to judge it by.');
    }

    add(quote.revenueGrowth >= 0.05 ? bull : bear, 1, 'Growth', `Revenue is up ${percent(quote.revenueGrowth)} on last year.`);

    if (today <= -0.02) add(bear, 1, 'Today', `Down ${percent(-today, 1)} today.`);
    else if (today >= 0.02) add(bull, 1, 'Today', `Up ${percent(today, 1)} today.`);

    const drop = 1 - quote.price / high52;
    if (drop >= 0.2) add(bear, 1, '52-week high', `${percent(drop)} under its 52-week high of ${money(high52)}.`);

    if (holding) {
        const share = equity(holding, quote.price) / total;
        if (share >= 0.25) add(bear, 1, 'Your position', `${quote.ticker} is already ${percent(share)} of your portfolio.`);
    }

    const weight = (list) => list.reduce((sum, signal) => sum + signal.weight, 0);
    // One extra on each side: a handful of signals can never add up to certainty.
    const confidence = Math.round((100 * (weight(bull) + 1)) / (weight(bull) + weight(bear) + 2));
    return {
        bull: { title: 'Bull case', confidence, signals: bull },
        bear: { title: 'Bear case', confidence: 100 - confidence, signals: bear },
    };
}

// What a dip means for the shares they actually have.
export function dipRelevance(quote, holding) {
    if (!holding) return `You don't hold ${quote.ticker}, so nothing changes for you.`;
    const gain = profit(holding, quote.price);
    const side = `${holding.shares} ${holding.shares === 1 ? 'share' : 'shares'} ${holding.position}`;
    return `You're ${side} at ${money(holding.avgCost)}, ${gain >= 0 ? 'up' : 'down'} ${percent(Math.abs(gain) / costBasis(holding), 1)} at ${money(quote.price)}.`;
}
