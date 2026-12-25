import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { colors, typography, spacing, borderRadius } from '../styles/theme';
import { costBasis, equity, money, profit, summary } from '../logic/trading';

function HoldingCard({ holding, quote, onOpen, onAnalyze, onSell }) {
    const isLong = holding.position === 'long';
    const gain = profit(holding, quote.price);
    const gainPercent = (gain / costBasis(holding)) * 100;
    const isProfit = gain >= 0;
    const sign = isProfit ? '+' : '';

    return (
        <View style={styles.holdingCard}>
            <TouchableOpacity activeOpacity={0.7} style={styles.holdingHeader} onPress={onOpen} accessibilityRole="button">
                <View style={styles.holdingLeft}>
                    <View style={styles.tickerRow}>
                        <Text style={styles.holdingTicker}>{holding.ticker}</Text>
                        <View style={[styles.positionBadge, isLong ? styles.longBadge : styles.shortBadge]}>
                            <Text style={[styles.positionText, isLong ? styles.longText : styles.shortText]}>
                                {isLong ? '▲ LONG' : '▼ SHORT'}
                            </Text>
                        </View>
                    </View>
                    <Text style={styles.holdingName}>{quote.name}</Text>
                </View>
                <View style={styles.holdingRight}>
                    <Text style={styles.holdingPrice}>{money(quote.price)}</Text>
                    <Text style={[styles.holdingReturn, { color: isProfit ? colors.stockGreen : colors.stockRed }]}>
                        {sign}{money(gain)} ({sign}{gainPercent.toFixed(1)}%)
                    </Text>
                </View>
            </TouchableOpacity>

            <View style={styles.statsGrid}>
                <View style={styles.statBox}><Text style={styles.statBoxLabel}>Shares</Text><Text style={styles.statBoxValue}>{holding.shares}</Text></View>
                <View style={styles.statBox}><Text style={styles.statBoxLabel}>Avg Cost</Text><Text style={styles.statBoxValue}>{money(holding.avgCost)}</Text></View>
                <View style={styles.statBox}><Text style={styles.statBoxLabel}>Value</Text><Text style={styles.statBoxValue}>${(equity(holding, quote.price) / 1000).toFixed(1)}K</Text></View>
                <View style={styles.statBox}><Text style={styles.statBoxLabel}>Since</Text><Text style={styles.statBoxValue}>{holding.since}</Text></View>
            </View>

            <View style={styles.actionRow}>
                <TouchableOpacity activeOpacity={0.7} style={[styles.holdingActionBtn, styles.holdingActionSecondary]} onPress={onAnalyze}>
                    <Text style={styles.holdingActionText}>AI Analysis</Text>
                </TouchableOpacity>
                <TouchableOpacity activeOpacity={0.7} style={[styles.holdingActionBtn, styles.holdingActionRed]} onPress={onSell}>
                    <Text style={styles.holdingActionTextWhite}>{isLong ? 'Sell' : 'Cover'}</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

export default function PortfolioScreen({ quotes, account, alerts, onOpen, onAnalyze, onSell, onRemoveAlert, onReset }) {
    const { holdings: portfolio, cash } = account;
    const { total, gain, gainPercent } = summary(account, quotes);
    const sign = gain >= 0 ? '+' : '';
    const longCount = portfolio.filter(h => h.position === 'long').length;
    const shortCount = portfolio.filter(h => h.position === 'short').length;

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} bounces>
            <Text style={styles.screenTitle}>Portfolio</Text>

            <View style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>Total Portfolio Value</Text>
                <Text style={styles.summaryValue}>{money(total)}</Text>
                <View style={styles.summaryRow}>
                    <Text style={[styles.summaryPL, { color: gain >= 0 ? colors.stockGreen : colors.stockRed }]}>
                        {sign}{money(gain)} ({sign}{gainPercent.toFixed(1)}%)
                    </Text>
                    <Text style={styles.summaryToday}> on what you hold</Text>
                </View>
                <View style={styles.breakdownRow}>
                    <View style={styles.breakdownItem}>
                        <View style={[styles.breakdownDot, { backgroundColor: colors.stockGreen }]} />
                        <Text style={styles.breakdownText}>{longCount} Long</Text>
                    </View>
                    <View style={styles.breakdownItem}>
                        <View style={[styles.breakdownDot, { backgroundColor: colors.stockRed }]} />
                        <Text style={styles.breakdownText}>{shortCount} Short</Text>
                    </View>
                    <View style={styles.breakdownItem}>
                        <View style={[styles.breakdownDot, { backgroundColor: colors.textTertiary }]} />
                        <Text style={styles.breakdownText}>{money(cash)} Cash</Text>
                    </View>
                </View>
            </View>

            <Text style={styles.sectionTitle}>Holdings</Text>
            {portfolio.map((h) => (
                <HoldingCard
                    key={h.ticker} holding={h} quote={quotes[h.ticker]}
                    onOpen={() => onOpen(h.ticker)} onAnalyze={() => onAnalyze(h.ticker)} onSell={() => onSell(h.ticker)}
                />
            ))}
            {portfolio.length === 0 && <Text style={styles.emptyText}>Nothing here yet. Open a stock and ask the co-trader.</Text>}

            {alerts.length > 0 && <Text style={styles.sectionTitle}>Price Alerts</Text>}
            {alerts.map((a) => (
                <View key={a.id} style={styles.alertRow}>
                    <Text style={styles.alertText}>{a.ticker} {a.direction} {money(a.target)}</Text>
                    <TouchableOpacity onPress={() => onRemoveAlert(a.id)} hitSlop={12} accessibilityRole="button" accessibilityLabel={`Remove ${a.ticker} alert`}>
                        <Text style={styles.alertRemove}>Remove</Text>
                    </TouchableOpacity>
                </View>
            ))}

            <TouchableOpacity onPress={onReset} style={styles.resetButton} accessibilityRole="button">
                <Text style={styles.resetText}>Start the demo over</Text>
            </TouchableOpacity>
            <View style={{ height: 80 }} />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    emptyText: { ...typography.subheadline, color: colors.textSecondary, marginBottom: spacing.md },
    alertRow: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        backgroundColor: colors.cardBackground, borderRadius: borderRadius.md,
        marginBottom: spacing.sm, padding: spacing.lg,
    },
    alertText: { ...typography.subheadline, color: colors.textPrimary, fontWeight: '600' },
    alertRemove: { ...typography.subheadline, color: colors.stockRed },
    resetButton: { alignItems: 'center', padding: spacing.lg, marginTop: spacing.md },
    resetText: { ...typography.subheadline, color: colors.textSecondary },
    container: { flex: 1, backgroundColor: colors.background },
    scrollContent: { paddingTop: 16, paddingHorizontal: spacing.lg },
    screenTitle: { ...typography.largeTitle, color: colors.textPrimary, marginBottom: spacing.lg },
    summaryCard: { backgroundColor: colors.cardBackground, borderRadius: borderRadius.lg, padding: spacing.lg, marginBottom: spacing.xl },
    summaryLabel: { ...typography.footnote, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: spacing.xs },
    summaryValue: { fontSize: 34, fontWeight: '700', color: colors.textPrimary, marginBottom: spacing.xs },
    summaryRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
    summaryPL: { ...typography.subheadline, fontWeight: '600' },
    summaryToday: { ...typography.subheadline, color: colors.textSecondary },
    breakdownRow: { flexDirection: 'row', paddingTop: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.separator },
    breakdownItem: { flexDirection: 'row', alignItems: 'center', marginRight: spacing.xl },
    breakdownDot: { width: 8, height: 8, borderRadius: 4, marginRight: spacing.xs },
    breakdownText: { ...typography.caption1, color: colors.textSecondary, fontWeight: '600' },
    sectionTitle: { ...typography.title2, color: colors.textPrimary, marginBottom: spacing.md },
    holdingCard: { backgroundColor: colors.cardBackground, borderRadius: borderRadius.lg, padding: spacing.lg, marginBottom: spacing.md },
    holdingHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.md },
    holdingLeft: { flex: 1 },
    tickerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 2 },
    holdingTicker: { ...typography.headline, color: colors.textPrimary, marginRight: spacing.sm },
    positionBadge: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: borderRadius.sm },
    longBadge: { backgroundColor: colors.stockGreenDim },
    shortBadge: { backgroundColor: colors.stockRedDim },
    positionText: { ...typography.caption2, fontWeight: '700', letterSpacing: 0.5 },
    longText: { color: colors.stockGreen },
    shortText: { color: colors.stockRed },
    holdingName: { ...typography.caption1, color: colors.textSecondary },
    holdingRight: { alignItems: 'flex-end' },
    holdingPrice: { ...typography.headline, color: colors.textPrimary },
    holdingReturn: { ...typography.caption1, fontWeight: '600' },
    statsGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.md, backgroundColor: colors.cardBackgroundElevated, borderRadius: borderRadius.md, padding: spacing.md },
    statBox: { alignItems: 'center' },
    statBoxLabel: { ...typography.caption2, color: colors.textTertiary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 3 },
    statBoxValue: { ...typography.footnote, color: colors.textPrimary, fontWeight: '600' },
    actionRow: { flexDirection: 'row', gap: spacing.sm },
    holdingActionBtn: { flex: 1, paddingVertical: spacing.md, borderRadius: borderRadius.md, alignItems: 'center', minHeight: 44, justifyContent: 'center' },
    holdingActionSecondary: { backgroundColor: colors.cardBackgroundElevated, borderWidth: 1, borderColor: colors.separator },
    holdingActionRed: { backgroundColor: colors.stockRed },
    holdingActionText: { ...typography.subheadline, color: colors.aiGlow, fontWeight: '600' },
    holdingActionTextWhite: { ...typography.subheadline, color: '#FFF', fontWeight: '600' },
});
