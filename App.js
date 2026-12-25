import React, { useState, useCallback } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Platform } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import StocksScreen from './screens/StocksScreen';
import PortfolioScreen from './screens/PortfolioScreen';
import NewsScreen from './screens/NewsScreen';
import CoTraderSheet from './components/CoTraderSheet';
import DipInsightSheet from './components/DipInsightSheet';
import Toast from './components/Toast';
import useDemo from './logic/useDemo';
import { colors, typography } from './styles/theme';
import { FRAMED, PHONE_HEIGHT, PHONE_WIDTH } from './styles/frame';

const TABS = [['stocks', 'Stocks'], ['portfolio', 'Portfolio'], ['news', 'News']];

export default function App() {
  const [activeTab, setActiveTab] = useState('stocks');
  const [selected, setSelected] = useState('AAPL');
  // The co-trader sheet: which stock, and whether it opens on the sell form.
  const [sheet, setSheet] = useState(null);
  const [dip, setDip] = useState(null);

  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' });
  const showToast = useCallback((message, type = 'success') => setToast({ visible: true, message, type }), []);
  const hideToast = useCallback(() => setToast((prev) => ({ ...prev, visible: false })), []);

  const demo = useDemo(showToast);
  const { quotes, account, alerts } = demo;
  const holdingOf = (ticker) => account.holdings.find((h) => h.ticker === ticker);

  const openStock = (ticker) => {
    setSelected(ticker);
    setActiveTab('stocks');
  };

  const appContent = (
    <View style={styles.appContainer}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.screenContainer}>
          {activeTab === 'stocks' ? (
            <StocksScreen
              quotes={quotes}
              ticker={selected}
              holding={holdingOf(selected)}
              onSelect={openStock}
              onOpenCoTrader={() => setSheet({ ticker: selected })}
              onDipPress={setDip}
            />
          ) : activeTab === 'portfolio' ? (
            <PortfolioScreen
              quotes={quotes}
              account={account}
              alerts={alerts}
              onOpen={openStock}
              onAnalyze={(ticker) => setSheet({ ticker })}
              onSell={(ticker) => setSheet({ ticker, selling: true })}
              onRemoveAlert={demo.removeAlert}
              onReset={demo.reset}
            />
          ) : (
            <NewsScreen holdings={account.holdings} onSelect={openStock} />
          )}
        </View>
        <View style={styles.tabBar}>
          {TABS.map(([key, label]) => (
            <TouchableOpacity
              key={key} style={styles.tab} onPress={() => setActiveTab(key)} activeOpacity={0.6}
              accessibilityRole="tab" accessibilityState={{ selected: activeTab === key }}
            >
              <Text style={[styles.tabLabel, activeTab === key && styles.tabLabelActive]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </SafeAreaView>
      {sheet && (
        <CoTraderSheet
          key={sheet.ticker}
          quotes={quotes}
          account={account}
          ticker={sheet.ticker}
          startSelling={sheet.selling}
          onClose={() => setSheet(null)}
          onBuy={demo.buy}
          onSell={demo.sell}
          onAddAlert={demo.addAlert}
        />
      )}
      {dip && (
        <DipInsightSheet dip={dip} quote={quotes[selected]} holding={holdingOf(selected)} onClose={() => setDip(null)} />
      )}
      <Toast message={toast.message} type={toast.type} visible={toast.visible} onHide={hideToast} />
    </View>
  );

  // On web, wrap in iPhone frame for demo presentation
  if (FRAMED) {
    return (
      <SafeAreaProvider>
        <View style={styles.webBackground}>
          <View style={styles.iphoneFrame}>
            <View style={styles.iphoneScreen}>
              {appContent}
            </View>
            <View style={styles.homeIndicatorBar}>
              <View style={styles.homeIndicator} />
            </View>
          </View>
        </View>
      </SafeAreaProvider>
    );
  }

  // On mobile / narrow screen, render full screen
  return <SafeAreaProvider>{appContent}</SafeAreaProvider>;
}

const styles = StyleSheet.create({
  // --- Web iPhone frame ---
  webBackground: {
    flex: 1,
    backgroundColor: '#0A0A0A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iphoneFrame: {
    width: PHONE_WIDTH,
    height: PHONE_HEIGHT,
    borderRadius: 44,
    borderWidth: 3,
    borderColor: '#333',
    backgroundColor: '#000',
    overflow: 'hidden',
    position: 'relative',
    ...Platform.select({
      web: { boxShadow: '0px 20px 40px rgba(0,0,0,0.5)' },
      default: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 20 },
        shadowOpacity: 0.5,
        shadowRadius: 40,
        elevation: 40,
      },
    }),
  },

  iphoneScreen: {
    flex: 1,
    paddingTop: 12,
  },
  homeIndicatorBar: {
    height: 34,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  homeIndicator: {
    width: 134,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#333',
  },

  // --- App layout ---
  appContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  safeArea: {
    flex: 1,
    backgroundColor: '#000',
  },
  screenContainer: {
    flex: 1,
  },

  // --- Tab Bar ---
  tabBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(28, 28, 30, 0.95)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.separator,
    paddingBottom: Platform.OS === 'ios' ? 20 : 12,
    paddingTop: 12,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    ...typography.footnote,
    color: colors.textTertiary,
    fontWeight: '600',
  },
  tabLabelActive: {
    color: colors.systemBlue,
  },
});
