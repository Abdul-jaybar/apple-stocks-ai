import React, { useRef } from 'react';
import {
    View, Text, ScrollView, StyleSheet, TouchableOpacity, Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors, typography, spacing, borderRadius } from '../styles/theme';
import { dips, newsItems } from '../data/mockData';
import { indicators } from '../logic/analysis';
import { money } from '../logic/trading';
import StockHeader from '../components/StockHeader';
import StockChart from '../components/StockChart';
import WatchlistItem from '../components/WatchlistItem';
import NewsFeed from '../components/NewsFeed';

const WATCHLIST = ['AAPL', 'TSLA', 'MSFT', 'GOOGL'];

export default function StocksScreen({ quotes, ticker, holding, onSelect, onOpenCoTrader, onDipPress }) {
    const stock = quotes[ticker];
    const { high52, low52 } = indicators(stock);
    // A stock opened from the portfolio joins the list while you're looking at it.
    const list = WATCHLIST.includes(ticker) ? WATCHLIST : [...WATCHLIST, ticker];
    const scroll = useRef(null);

    const select = (next) => {
        onSelect(next);
        scroll.current?.scrollTo({ y: 0, animated: true });
    };

    const openCoTrader = () => {
        if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onOpenCoTrader();
    };

    const now = new Date();
    const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

    return (
        <View style={styles.container}>
            <ScrollView ref={scroll} style={styles.scrollView} contentContainerStyle={styles.scrollContent}
                bounces showsVerticalScrollIndicator={false}>

                {/* Header */}
                <View style={styles.topNav}>
                    <Text style={styles.dateText}>{dateStr}</Text>
                    <Text style={styles.screenTitle}>Apple Stocks <Text style={styles.screenTitleAi}>but Better</Text></Text>
                </View>

                {/* Stock Detail */}
                <StockHeader stock={stock} />

                {/* Holdings badge + Co-Trader button */}
                <View style={styles.badgeRow}>
                    {holding && (
                        <View style={styles.holdingBadge}>
                            <Text style={styles.holdingBadgeText}>
                                {holding.shares} shares · {holding.position.toUpperCase()} · Avg {money(holding.avgCost)}
                            </Text>
                        </View>
                    )}
                    <TouchableOpacity onPress={openCoTrader} activeOpacity={0.7} style={styles.coTraderButton}>
                        <Text style={styles.coTraderLabel}>Co-Trader</Text>
                    </TouchableOpacity>
                </View>

                {/* Chart with dip markers */}
                <StockChart
                    key={ticker}
                    quote={stock}
                    dips={dips[ticker]}
                    onDipPress={onDipPress}
                />

                {/* Stats */}
                <View style={styles.statsRow}>
                    <StatItem label="Open" value={money(stock.open)} />
                    <StatItem label="High" value={money(stock.dayHigh)} />
                    <StatItem label="Low" value={money(stock.dayLow)} />
                    <StatItem label="Vol" value={stock.volume} />
                </View>
                <View style={styles.statsRow}>
                    <StatItem label="P/E" value={stock.pe ?? 'None'} />
                    <StatItem label="52W High" value={money(high52)} />
                    <StatItem label="52W Low" value={money(low52)} />
                    <StatItem label="Prev" value={money(stock.previousClose)} />
                </View>

                <View style={styles.sectionSeparator} />

                {/* Watchlist */}
                <View style={styles.watchlistSection}>
                    <Text style={styles.watchlistTitle}>Watchlist</Text>
                    {list.map((item, index) => (
                        <WatchlistItem key={item} item={quotes[item]} isLast={index === list.length - 1}
                            isSelected={item === ticker} onPress={() => select(item)} />
                    ))}
                </View>

                <View style={styles.sectionSeparator} />

                {/* News */}
                <NewsFeed title={`${ticker} News`} items={newsItems.filter((n) => n.ticker === ticker)} onSelect={select} />

                <View style={{ height: 80 }} />
            </ScrollView>
        </View>
    );
}

function StatItem({ label, value }) {
    return (
        <View style={styles.statItem}>
            <Text style={styles.statLabel}>{label}</Text>
            <Text style={styles.statValue}>{value}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scrollView: { flex: 1 },
    scrollContent: { paddingTop: 12 },
    topNav: { paddingHorizontal: spacing.lg, marginBottom: spacing.sm },
    dateText: { ...typography.footnote, color: colors.textSecondary, marginBottom: spacing.xs },
    screenTitle: { ...typography.largeTitle, color: colors.textPrimary },
    screenTitleAi: { ...typography.largeTitle, color: colors.aiGlow, fontStyle: 'italic' },
    badgeRow: { flexDirection: 'row', paddingHorizontal: spacing.lg, marginTop: spacing.xs, marginBottom: spacing.xs, alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
    holdingBadge: {
        backgroundColor: colors.cardBackground, paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
        borderRadius: borderRadius.pill, borderWidth: 1, borderColor: colors.separator,
    },
    holdingBadgeText: { ...typography.caption1, color: colors.textSecondary, fontWeight: '600' },
    coTraderButton: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(10, 132, 255, 0.12)',
        paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.pill,
        minHeight: 44, minWidth: 44,
    },
    coTraderLabel: { ...typography.subheadline, color: colors.systemBlue, fontWeight: '600' },
    statsRow: { flexDirection: 'row', paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.md, justifyContent: 'space-between' },
    statItem: { flex: 1, alignItems: 'center' },
    statLabel: { ...typography.caption2, color: colors.textTertiary, marginBottom: 3, textTransform: 'uppercase', letterSpacing: 0.5 },
    statValue: { ...typography.footnote, color: colors.textSecondary, fontWeight: '600' },
    sectionSeparator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.separator, marginHorizontal: spacing.lg, marginVertical: spacing.sm },
    watchlistSection: { paddingTop: spacing.sm },
    watchlistTitle: { ...typography.title2, color: colors.textPrimary, paddingHorizontal: spacing.lg, marginBottom: spacing.sm },
});
