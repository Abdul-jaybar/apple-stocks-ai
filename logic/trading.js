// The rules of the pretend brokerage. Plain functions, so they can be tested without the app.

const cents = (n) => Math.round(n * 100) / 100;
export const money = (n) => `${n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const count = (n) => `${n} ${n === 1 ? 'share' : 'shares'}`;

// A short makes money when the price falls, so its value moves the other way.
export const profit = (holding, price) => (holding.position === 'short' ? holding.avgCost - price : price - holding.avgCost) * holding.shares;
export const costBasis = (holding) => holding.avgCost * holding.shares;
export const equity = (holding, price) => costBasis(holding) + profit(holding, price);

export function summary({ holdings, cash }, quotes) {
    const cost = holdings.reduce((sum, h) => sum + costBasis(h), 0);
    const gain = holdings.reduce((sum, h) => sum + profit(h, quotes[h.ticker].price), 0);
    return { total: cash + cost + gain, gain, gainPercent: cost > 0 ? (gain / cost) * 100 : 0 };
}

const refuse = (message) => ({ ok: false, message });
const isCount = (shares) => Number.isInteger(shares) && shares > 0;

export function buy(account, quote, shares) {
    if (!isCount(shares)) return refuse('Enter a whole number of shares');
    const holding = account.holdings.find((h) => h.ticker === quote.ticker);
    if (holding?.position === 'short') return refuse(`Cover your ${quote.ticker} short before buying`);
    const cost = cents(shares * quote.price);
    if (cost > account.cash) return refuse(`Not enough cash (${money(account.cash)} available)`);

    const holdings = holding
        ? account.holdings.map((h) => (h === holding
            ? { ...h, shares: h.shares + shares, avgCost: cents((costBasis(h) + cost) / (h.shares + shares)) }
            : h))
        : [...account.holdings, { ticker: quote.ticker, shares, avgCost: quote.price, position: 'long', since: 'Today' }];
    return {
        ok: true,
        message: `Bought ${count(shares)} of ${quote.ticker} at ${money(quote.price)}`,
        account: { ...account, holdings, cash: cents(account.cash - cost) },
    };
}

// Sells a long or covers a short. Either way you get back what you put in, plus or minus the gain.
export function sell(account, quote, shares) {
    const holding = account.holdings.find((h) => h.ticker === quote.ticker);
    if (!holding) return refuse(`You don't hold ${quote.ticker}`);
    if (!isCount(shares)) return refuse('Enter a whole number of shares');
    if (shares > holding.shares) return refuse(`You only have ${count(holding.shares)} of ${quote.ticker}`);

    const received = cents(equity({ ...holding, shares }, quote.price));
    const cash = cents(account.cash + received);
    if (cash < 0) return refuse(`Not enough cash to cover (${money(account.cash)} available)`);
    const closed = shares === holding.shares;
    const holdings = closed
        ? account.holdings.filter((h) => h !== holding)
        : account.holdings.map((h) => (h === holding ? { ...h, shares: h.shares - shares } : h));
    const did = holding.position === 'short' ? 'Covered' : 'Sold';
    return {
        ok: true,
        closed,
        message: `${did} ${closed && shares > 1 ? 'all ' : ''}${count(shares)} of ${quote.ticker} at ${money(quote.price)}`,
        account: { ...account, holdings, cash },
    };
}

// What the co-trader suggests buying: up to 10% of the portfolio, and never more than the cash.
export function suggestedShares(account, quotes, ticker) {
    const budget = Math.min(account.cash, summary(account, quotes).total * 0.1);
    return Math.max(0, Math.floor(budget / quotes[ticker].price));
}

export function addAlert(alerts, quote, target, id = `${quote.ticker}-${target}`) {
    if (!Number.isFinite(target) || target <= 0) return refuse('Enter a price');
    if (cents(target) === quote.price) return refuse(`${quote.ticker} is already at ${money(target)}`);
    if (alerts.some((a) => a.ticker === quote.ticker && a.target === cents(target))) return refuse('You already have that alert');
    const alert = { id, ticker: quote.ticker, target: cents(target), direction: target > quote.price ? 'above' : 'below' };
    return { ok: true, message: `Alert set for ${quote.ticker} ${alert.direction} ${money(target)}`, alerts: [...alerts, alert] };
}

// Splits alerts into the ones the market has reached and the ones still waiting.
export function checkAlerts(alerts, quotes) {
    const reached = (a) => (a.direction === 'above' ? quotes[a.ticker].price >= a.target : quotes[a.ticker].price <= a.target);
    return { reached: alerts.filter(reached), waiting: alerts.filter((a) => !reached(a)) };
}

// Turns whatever was saved into a usable account, or null if it can't be trusted.
export function restore(saved, quotes) {
    try {
        const { cash, holdings, alerts } = JSON.parse(saved);
        const goodHolding = (h) => quotes[h.ticker] && isCount(h.shares) && h.avgCost > 0 && ['long', 'short'].includes(h.position);
        const goodAlert = (a) => quotes[a.ticker] && a.target > 0 && ['above', 'below'].includes(a.direction);
        if (!Number.isFinite(cash) || cash < 0 || !holdings.every(goodHolding) || !alerts.every(goodAlert)) return null;
        return { account: { cash, holdings }, alerts };
    } catch {
        return null;
    }
}
