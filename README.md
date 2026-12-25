# Apple Stocks but Better

A stocks app built with React Native and Expo. It looks like the iOS Stocks app and adds a co-trader panel, dip markers on the chart, price alerts, and a filtered news feed. You trade pretend money on made-up prices.

## Features

- Main stock view with an SVG price chart you can drag to scrub, over any period from 1D to ALL
- Prices that move every few seconds, like an open market
- Co-trader panel that weighs each stock's own numbers (RSI, 200-day average, P/E, growth, how much you already hold) into a bull case and a bear case
- Buying, selling and covering shorts, checked against your cash and shares
- Price alerts while the app is open
- Dip markers on the chart that open a short explanation of the drop
- Portfolio tab with holdings, alerts, and profit and loss for longs and shorts
- Watchlist with small sparkline charts. Tap one to open it
- News tab that sorts headlines into signal and noise by what you hold
- Your portfolio and alerts are kept between launches
- Haptics on iOS and Android
- Dark theme

The prices, companies' numbers and news are all sample data. The co-trader is a set of fixed rules in `logic/analysis.js`, not a language model, and nothing here is financial advice.

## Running it

```bash
git clone https://github.com/Abdul-jaybar/apple-stocks-ai.git
cd apple-stocks-ai
npm install
npx expo start
```

Scan the QR code with Expo Go on your phone, or press `w` to open it in the browser. On a wide browser window the app is shown inside a phone frame.

## Stack

- React Native 0.83
- Expo SDK 55
- react-native-svg for charts
- expo-haptics
- react-native-safe-area-context

## Folders

```
App.js            tab navigation and app state
screens/          Stocks, Portfolio and News screens
components/       chart, header, sheets, watchlist row, news cards, toast
logic/            trading rules, analysis and saved state
data/             sample prices, holdings and news
styles/           colors, spacing, type and the phone frame
test/             tests for the rules: npm test (nothing to install)
```

## License

MIT
