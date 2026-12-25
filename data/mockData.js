// Sample people and stories for the demo. Prices live in quotes.js.

export const userProfile = {
    name: 'Alex',
    strategy: 'Long-Term (10+ years)',
};

export const initialAccount = {
    cash: 15420,
    holdings: [
        { ticker: 'WS', shares: 350, avgCost: 12.4, position: 'long', since: 'Jan 2024' },
        { ticker: 'AAPL', shares: 25, avgCost: 165.2, position: 'long', since: 'Mar 2023' },
        { ticker: 'TSLA', shares: 15, avgCost: 220.5, position: 'short', since: 'Nov 2024' },
    ],
};

// Markers on the 1D chart. index is the point on the chart.
export const dips = {
    AAPL: [
        {
            index: 30,
            headline: 'Earnings Rumor: Services Revenue Miss Speculated',
            detail: 'Unverified reports suggest Apple may miss Q4 services revenue estimates by 3%. Hardware sales remain strong.',
            verdict: 'Low Impact',
            color: '#FF9F0A',
        },
        {
            index: 66,
            headline: 'Market-Wide Sell-Off Hits Tech Sector',
            detail: 'Broad market correction triggered by Fed rate concerns. All big tech stocks are down. Not specific to Apple.',
            verdict: 'Noise',
            color: '#34C759',
        },
        {
            index: 85,
            headline: 'Analyst Downgrade: Price Target Cut to $175',
            detail: 'An analyst cuts Apple from "Buy" to "Hold", citing near-term margin compression from new AI server costs.',
            verdict: 'Watch Closely',
            color: '#FF3B30',
        },
    ],
};

export const newsItems = [
    {
        id: '1',
        ticker: 'AAPL',
        source: 'Analyst Watch',
        timestamp: '1h ago',
        headline: 'Apple Slides After a Downgrade and a Sector Sell-Off',
        summary: 'One analyst moved Apple to "Hold" on AI server costs while the whole sector fell on rate worries. Services revenue is still growing and iPhone sales are solid.',
        signal: true,
    },
    {
        id: '2',
        ticker: 'WS',
        source: 'Market Analysis',
        timestamp: '2h ago',
        headline: 'Wealthsimple AUM Hits Record $45B Despite Market Dip',
        summary: 'Assets under management grew 22% year-over-year, driven by strong inflows from the 18-35 demographic and the new premium subscription tier.',
        signal: true,
    },
    {
        id: '3',
        ticker: 'WS',
        source: 'Competitor Watch',
        timestamp: '4h ago',
        headline: 'Big Bank Zero-Fee Launch Delayed to Q3',
        summary: 'A planned zero-commission trading platform from a big bank has been pushed back, giving Wealthsimple more room in the Canadian market.',
        signal: true,
    },
    {
        id: '4',
        ticker: 'TSLA',
        source: 'Social Buzz',
        timestamp: '5h ago',
        headline: 'Tesla Trends Online After a Blurry Prototype Photo',
        summary: 'A photo said to show an unannounced model is being shared widely. Nothing about it has been confirmed.',
        signal: false,
    },
    {
        id: '5',
        ticker: 'MSFT',
        source: 'Market Wrap',
        timestamp: '6h ago',
        headline: 'Microsoft Little Changed in Quiet Trading',
        summary: 'Shares moved less than 1% with no company news.',
        signal: false,
    },
];
