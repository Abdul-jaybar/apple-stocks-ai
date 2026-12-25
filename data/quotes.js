// Sample market data. Prices are made up but always the same on launch, so every screen agrees.

// Small seeded random generator (mulberry32).
export function seeded(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const cents = (n) => Math.round(n * 100) / 100;

export const PERIODS = ['1D', '1W', '1M', '3M', '6M', '1Y', 'ALL'];

// Closing prices kept per stock: about four years of trading days.
const DAYS = 1000;
const PERIOD_DAYS = { '1W': 5, '1M': 21, '3M': 63, '6M': 126, '1Y': 252, ALL: DAYS };

// The hero chart: a rally, then three dips that carry AI markers.
function appleDay(random) {
    const points = [];
    let price = 184.2;
    const step = (count, move) => {
        for (let i = 0; i < count; i++) {
            price += move(i);
            points.push(cents(price));
        }
    };
    step(25, (i) => 0.4 + Math.sin(i * 0.5) * 0.3 + (random() - 0.45) * 0.4);
    step(10, () => -0.6 - random() * 0.3);
    step(15, () => 0.3 + (random() - 0.4) * 0.3);
    step(10, () => (random() - 0.5) * 0.4);
    step(12, (i) => -0.5 - (i / 11) ** 2 * 0.8);
    step(8, () => 0.2 + (random() - 0.4) * 0.2);
    step(10, (i) => -0.4 - (i / 9) * 1.2);
    return points;
}

// Any other day: a noisy walk that starts and ends where it should.
function plainDay(open, close, random) {
    const points = [];
    let drift = 0;
    for (let i = 0; i < 90; i++) {
        drift += (random() - 0.5) * open * 0.0025;
        const along = i / 89;
        // The wander fades out towards both ends.
        points.push(cents(open + (close - open) * along + drift * Math.sin(Math.PI * along)));
    }
    points[89] = close;
    return points;
}

// Daily closes, walked backwards from yesterday so the history always meets today's price.
function history(previousClose, yearlyGrowth, swing, random) {
    const closes = [previousClose];
    const daily = Math.log(1 + yearlyGrowth) / 252;
    for (let i = 1; i < DAYS; i++) {
        const move = daily + (random() - 0.5) * 2 * swing;
        closes.unshift(cents(closes[0] / Math.exp(move)));
    }
    return closes;
}

const COMPANIES = [
    { ticker: 'AAPL', name: 'Apple Inc.', seed: 11, previousClose: 184.2, growth: 0.12, swing: 0.016, volume: '52.8M', pe: 28.2, peAverage: 30.1, revenueGrowth: 0.08 },
    { ticker: 'TSLA', name: 'Tesla, Inc.', seed: 27, previousClose: 243.98, close: 248.42, growth: 0.15, swing: 0.032, volume: '96.1M', pe: 71.5, peAverage: 62.4, revenueGrowth: 0.03 },
    { ticker: 'MSFT', name: 'Microsoft Corporation', seed: 35, previousClose: 380.97, close: 378.91, growth: 0.18, swing: 0.013, volume: '21.4M', pe: 34.6, peAverage: 33.8, revenueGrowth: 0.15 },
    { ticker: 'GOOGL', name: 'Alphabet Inc.', seed: 42, previousClose: 141.36, close: 141.8, growth: 0.16, swing: 0.015, volume: '24.9M', pe: 23.1, peAverage: 25.4, revenueGrowth: 0.13 },
    { ticker: 'WS', name: 'Wealthsimple Inc.', seed: 58, previousClose: 14.1, close: 13.85, growth: 0.25, swing: 0.026, volume: '3.2M', pe: null, peAverage: null, revenueGrowth: 0.22 },
];

function makeQuote(company) {
    const random = seeded(company.seed);
    const day = company.ticker === 'AAPL'
        ? appleDay(random)
        : plainDay(cents(company.previousClose * (1 + (random() - 0.5) * 0.006)), company.close, random);
    return {
        ticker: company.ticker,
        name: company.name,
        price: day[day.length - 1],
        previousClose: company.previousClose,
        open: day[0],
        dayHigh: Math.max(...day),
        dayLow: Math.min(...day),
        volume: company.volume,
        pe: company.pe,
        peAverage: company.peAverage,
        revenueGrowth: company.revenueGrowth,
        day,
        closes: history(company.previousClose, company.growth, company.swing, random),
    };
}

export function initialQuotes() {
    return Object.fromEntries(COMPANIES.map((company) => [company.ticker, makeQuote(company)]));
}

export const change = (quote) => cents(quote.price - quote.previousClose);
export const changePercent = (quote) => (quote.price / quote.previousClose - 1) * 100;

// Points for the chart. Long periods are thinned so the line stays readable.
export function chartPoints(quote, period) {
    if (period === '1D') return quote.day;
    const points = [...quote.closes.slice(-PERIOD_DAYS[period]), quote.price];
    const most = 120;
    if (points.length <= most) return points;
    return Array.from({ length: most }, (_, i) => points[Math.round((i * (points.length - 1)) / (most - 1))]);
}

// One small move of the pretend market. Prices are gently pulled back to where they began,
// so an app left open all day doesn't wander off.
export function tick(quotes, random = Math.random) {
    return Object.fromEntries(Object.entries(quotes).map(([ticker, quote]) => {
        const home = quote.home ?? quote.price;
        const move = (random() - 0.5) * 0.003 + (home / quote.price - 1) * 0.02;
        const price = Math.max(0.01, cents(quote.price * (1 + move)));
        return [ticker, {
            ...quote,
            home,
            price,
            dayHigh: Math.max(quote.dayHigh, price),
            dayLow: Math.min(quote.dayLow, price),
            day: [...quote.day.slice(0, -1), price],
        }];
    }));
}
