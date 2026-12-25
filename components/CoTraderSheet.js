import React, { useState, useEffect, useRef } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, TouchableWithoutFeedback,
    Modal, Animated, ScrollView, Platform, PanResponder, TextInput,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors, typography, spacing, borderRadius } from '../styles/theme';
import { SCREEN_HEIGHT } from '../styles/frame';
import { userProfile } from '../data/mockData';
import { analyse } from '../logic/analysis';
import { equity, money, suggestedShares, summary } from '../logic/trading';

const SHEET_HEIGHT = SCREEN_HEIGHT * 0.82;

function ScenarioCard({ scenario, variant, label, sublabel, disabled, onPress }) {
    const isBull = variant === 'bull';

    const handlePress = () => {
        if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onPress();
    };

    return (
        <View style={[styles.scenarioCard, isBull ? styles.scenarioCardBull : styles.scenarioCardBear]}>
            <View style={styles.scenarioHeader}>
                <Text style={styles.scenarioTitle}>{scenario.title}</Text>
                <View style={[styles.confidenceBadge, isBull ? styles.confidenceBull : styles.confidenceBear]}>
                    <Text style={[styles.confidenceText, { color: isBull ? colors.stockGreen : colors.stockRed }]}>
                        {scenario.confidence}%
                    </Text>
                </View>
            </View>
            {scenario.signals.length === 0 && <Text style={[styles.signalDetail, styles.signalRow]}>Nothing points this way right now.</Text>}
            {scenario.signals.map((signal) => (
                <View key={signal.label} style={styles.signalRow}>
                    <View style={styles.signalContent}>
                        <Text style={styles.signalLabel}>{signal.label}</Text>
                        <Text style={styles.signalDetail}>{signal.detail}</Text>
                    </View>
                </View>
            ))}
            <TouchableOpacity
                activeOpacity={0.7} onPress={handlePress} disabled={disabled} accessibilityRole="button"
                style={[styles.actionButton, isBull ? styles.actionPrimary : styles.actionSecondary, disabled && styles.actionDisabled]}
            >
                <Text style={[styles.actionLabel, isBull ? styles.actionLabelPrimary : styles.actionLabelSecondary]}>{label}</Text>
                <Text style={[styles.actionSublabel, !isBull && { color: colors.textTertiary }]}>{sublabel}</Text>
            </TouchableOpacity>
        </View>
    );
}

// A number box with quick picks, a confirm button and a way back.
function AmountForm({ title, subtitle, placeholder, value, onChange, hint, picks, confirm, onConfirm, onBack }) {
    return (
        <View style={styles.sellConfirmBox}>
            <Text style={styles.sellTitle}>{title}</Text>
            <Text style={styles.sellSubtitle}>{subtitle}</Text>
            <View style={styles.sellInputRow}>
                <TextInput
                    style={styles.sellInput} value={value} onChangeText={onChange} onSubmitEditing={onConfirm}
                    placeholder={placeholder} placeholderTextColor={colors.textTertiary}
                    keyboardType="numeric" accessibilityLabel={placeholder}
                />
                <Text style={styles.sellValue}>{hint}</Text>
            </View>
            <View style={styles.quickSellRow}>
                {picks.map(([label, amount]) => (
                    <TouchableOpacity key={label} style={styles.quickSellBtn} onPress={() => onChange(String(amount))} accessibilityRole="button">
                        <Text style={styles.quickSellText}>{label}</Text>
                    </TouchableOpacity>
                ))}
            </View>
            <TouchableOpacity style={styles.confirmSellBtn} onPress={onConfirm} activeOpacity={0.7} accessibilityRole="button">
                <Text style={styles.confirmSellText}>{confirm}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onBack} style={styles.cancelBtn} accessibilityRole="button">
                <Text style={styles.cancelText}>Back to Analysis</Text>
            </TouchableOpacity>
        </View>
    );
}

export default function CoTraderSheet({ quotes, account, ticker, startSelling, onClose, onBuy, onSell, onAddAlert }) {
    const slideAnim = useRef(new Animated.Value(SHEET_HEIGHT)).current;
    const backdropAnim = useRef(new Animated.Value(0)).current;
    const [view, setView] = useState(startSelling ? 'sell' : 'analysis');
    const [shares, setShares] = useState('');
    const [target, setTarget] = useState('');

    const quote = quotes[ticker];
    const holding = account.holdings.find((h) => h.ticker === ticker);
    const { total } = summary(account, quotes);
    const { bull, bear } = analyse(quote, holding, total);
    const isShort = holding?.position === 'short';
    const suggested = suggestedShares(account, quotes, ticker);
    const typedShares = Number(shares);
    const typedTarget = Number(target);

    const closeSheet = () => {
        Animated.parallel([
            Animated.timing(slideAnim, { toValue: SHEET_HEIGHT, duration: 250, useNativeDriver: true }),
            Animated.timing(backdropAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
        ]).start(() => onClose());
    };

    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => false,
            onMoveShouldSetPanResponder: (_, gs) => gs.dy > 10,
            onPanResponderMove: (_, gs) => { if (gs.dy > 0) slideAnim.setValue(gs.dy); },
            onPanResponderRelease: (_, gs) => {
                if (gs.dy > 100 || gs.vy > 0.5) closeSheet();
                else Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, tension: 65, friction: 11 }).start();
            },
        })
    ).current;

    useEffect(() => {
        Animated.parallel([
            Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, tension: 65, friction: 11 }),
            Animated.timing(backdropAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
        ]).start();
    }, []);

    // The sheet only closes when the order went through. If not, the message says why.
    const place = (worked) => { if (worked) closeSheet(); };

    const Wrapper = Platform.OS === 'web' ? View : Modal;
    const wrapperProps = Platform.OS === 'web'
        ? { style: styles.webModalOverlay }
        : { transparent: true, visible: true, animationType: 'none', statusBarTranslucent: true, onRequestClose: closeSheet };

    return (
        <Wrapper {...wrapperProps}>
            <TouchableWithoutFeedback onPress={closeSheet}>
                <Animated.View style={[styles.backdrop, { opacity: backdropAnim }]} />
            </TouchableWithoutFeedback>
            <Animated.View style={[styles.sheet, { transform: [{ translateY: slideAnim }], height: SHEET_HEIGHT }]} {...panResponder.panHandlers}>
                <View style={styles.handleContainer}><View style={styles.handleBar} /></View>
                <ScrollView style={styles.sheetScroll} contentContainerStyle={styles.sheetContent} showsVerticalScrollIndicator={false} bounces keyboardShouldPersistTaps="handled">
                    <View style={styles.sheetHeader}>
                        <View style={styles.headerLeft}>
                            <Text style={styles.sheetTitle}>AI Co-Trader</Text>
                        </View>
                        <View style={styles.profileBadge}>
                            <Text style={styles.profileText}>{userProfile.name} · {userProfile.strategy}</Text>
                        </View>
                    </View>
                    <View style={styles.contextBar}>
                        <Text style={styles.contextText}>
                            {ticker} · {money(quote.price)}
                            {holding ? (
                                <>
                                    {` · ${((equity(holding, quote.price) / total) * 100).toFixed(0)}% of portfolio · `}
                                    <Text style={{ color: isShort ? colors.stockRed : colors.stockGreen }}>{holding.position.toUpperCase()}</Text>
                                    {` · ${holding.shares} shares`}
                                </>
                            ) : ' · Not in your portfolio'}
                        </Text>
                    </View>

                    {view === 'analysis' && (
                        <>
                            {isShort ? (
                                <ScenarioCard scenario={bull} variant="bull" onPress={() => setView('sell')}
                                    label="Cover your short" sublabel="A rising price costs you money" />
                            ) : (
                                <ScenarioCard scenario={bull} variant="bull" disabled={suggested === 0}
                                    onPress={() => place(onBuy(ticker, suggested))}
                                    label={suggested === 0 ? 'Not enough cash' : `Buy ${suggested} ${holding ? 'more ' : ''}${suggested === 1 ? 'share' : 'shares'}`}
                                    sublabel={suggested === 0 ? `One share is ${money(quote.price)}` : `About ${money(suggested * quote.price)}, up to 10% of your portfolio`} />
                            )}
                            <ScenarioCard scenario={bear} variant="bear"
                                onPress={() => { setTarget((quote.price * 0.95).toFixed(2)); setView('alert'); }}
                                label={holding ? 'Hold & Set Price Alert' : 'Wait & Set Price Alert'} sublabel="Get told when it reaches a price" />
                            {holding && !isShort && (
                                <TouchableOpacity onPress={() => setView('sell')} style={styles.cancelBtn} accessibilityRole="button">
                                    <Text style={styles.cancelText}>Sell shares</Text>
                                </TouchableOpacity>
                            )}
                        </>
                    )}

                    {view === 'sell' && holding && (
                        <AmountForm
                            title={isShort ? 'Cover Short' : 'Sell / Reduce Position'}
                            subtitle={`You have ${holding.shares} shares of ${ticker} ${holding.position}`}
                            placeholder={isShort ? 'Shares to cover' : 'Shares to sell'}
                            value={shares} onChange={setShares}
                            hint={`≈ ${money(typedShares > 0 ? equity({ ...holding, shares: typedShares }, quote.price) : 0)}`}
                            picks={[10, 25, 50, 100].map((pct) => [`${pct}%`, Math.max(1, Math.floor((holding.shares * pct) / 100))])}
                            confirm={isShort ? 'Confirm Cover Order' : 'Confirm Sell Order'}
                            onConfirm={() => place(onSell(ticker, typedShares))}
                            onBack={() => setView('analysis')}
                        />
                    )}

                    {view === 'alert' && (
                        <AmountForm
                            title="Price Alert"
                            subtitle={`${ticker} is at ${money(quote.price)}. Alerts work while the app is open.`}
                            placeholder="Alert price"
                            value={target} onChange={setTarget}
                            hint={typedTarget > 0 ? `${typedTarget >= quote.price ? '+' : ''}${((typedTarget / quote.price - 1) * 100).toFixed(1)}%` : ''}
                            picks={[-10, -5, 5, 10].map((pct) => [`${pct > 0 ? '+' : ''}${pct}%`, (quote.price * (1 + pct / 100)).toFixed(2)])}
                            confirm="Set Alert"
                            onConfirm={() => place(onAddAlert(ticker, typedTarget))}
                            onBack={() => setView('analysis')}
                        />
                    )}

                    <Text style={styles.disclaimer}>A demo with made-up prices and rule-based analysis. Not financial advice.</Text>
                    <View style={{ height: 40 }} />
                </ScrollView>
            </Animated.View>
        </Wrapper>
    );
}

const styles = StyleSheet.create({
    backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.6)' },
    webModalOverlay: { ...StyleSheet.absoluteFillObject, zIndex: 1000 },
    sheet: {
        position: 'absolute', bottom: 0, left: 0, right: 0,
        backgroundColor: colors.sheetBackground,
        borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl,
        ...Platform.select({
            web: { boxShadow: '0px -4px 12px rgba(0,0,0,0.4)' },
            default: { shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.4, shadowRadius: 12, elevation: 12 },
        }),
    },
    handleContainer: { alignItems: 'center', paddingTop: 10, paddingBottom: 6 },
    handleBar: { width: 36, height: 5, borderRadius: 3, backgroundColor: colors.textTertiary },
    sheetScroll: { flex: 1 },
    sheetContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxxl },
    sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md, marginTop: spacing.xs },
    headerLeft: { flexDirection: 'row', alignItems: 'center' },
    sheetTitle: { ...typography.title3, color: colors.textPrimary },
    profileBadge: { backgroundColor: colors.aiGlowDim, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: borderRadius.pill },
    profileText: { ...typography.caption2, color: colors.aiGlow, fontWeight: '600' },
    contextBar: { backgroundColor: colors.cardBackgroundElevated, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.sm, marginBottom: spacing.lg },
    contextText: { ...typography.footnote, color: colors.textSecondary },
    scenarioCard: { borderRadius: borderRadius.lg, padding: spacing.lg, marginBottom: spacing.md, borderWidth: 1 },
    scenarioCardBull: { backgroundColor: 'rgba(52,199,89,0.06)', borderColor: 'rgba(52,199,89,0.15)' },
    scenarioCardBear: { backgroundColor: 'rgba(255,59,48,0.06)', borderColor: 'rgba(255,59,48,0.15)' },
    scenarioHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
    scenarioTitle: { ...typography.headline, color: colors.textPrimary },
    confidenceBadge: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: borderRadius.pill },
    confidenceBull: { backgroundColor: colors.stockGreenDim },
    confidenceBear: { backgroundColor: colors.stockRedDim },
    confidenceText: { ...typography.caption1, fontWeight: '700' },
    signalRow: { flexDirection: 'row', marginBottom: spacing.md },
    signalContent: { flex: 1 },
    signalLabel: { ...typography.footnote, color: colors.textSecondary, fontWeight: '600', marginBottom: 2, textTransform: 'uppercase', letterSpacing: 0.5 },
    signalDetail: { ...typography.subheadline, color: colors.textPrimary, lineHeight: 20 },
    actionButton: { marginTop: spacing.sm, paddingVertical: spacing.md, borderRadius: borderRadius.md, alignItems: 'center', minHeight: 50, justifyContent: 'center' },
    actionPrimary: { backgroundColor: colors.stockGreen },
    actionSecondary: { backgroundColor: colors.cardBackgroundElevated, borderWidth: 1, borderColor: colors.separator },
    actionDisabled: { opacity: 0.5 },
    actionLabel: { ...typography.headline, marginBottom: 2 },
    actionLabelPrimary: { color: '#FFF' },
    actionLabelSecondary: { color: colors.textPrimary },
    actionSublabel: { ...typography.caption1, color: 'rgba(255,255,255,0.7)' },
    disclaimer: { ...typography.caption2, color: colors.textTertiary, textAlign: 'center', marginTop: spacing.sm },
    // Sell confirm
    sellConfirmBox: { backgroundColor: 'rgba(255,59,48,0.06)', borderRadius: borderRadius.lg, padding: spacing.lg, borderWidth: 1, borderColor: 'rgba(255,59,48,0.15)' },
    sellTitle: { ...typography.title3, color: colors.textPrimary, marginBottom: spacing.xs },
    sellSubtitle: { ...typography.subheadline, color: colors.textSecondary, marginBottom: spacing.lg },
    sellInputRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
    sellInput: {
        flex: 1, backgroundColor: colors.cardBackgroundElevated, borderRadius: borderRadius.md,
        paddingHorizontal: spacing.md, paddingVertical: spacing.md, ...typography.headline, color: colors.textPrimary,
        borderWidth: 1, borderColor: colors.separator, marginRight: spacing.md,
    },
    sellValue: { ...typography.headline, color: colors.textSecondary, minWidth: 80 },
    quickSellRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
    quickSellBtn: { flex: 1, backgroundColor: colors.cardBackgroundElevated, paddingVertical: spacing.sm, borderRadius: borderRadius.md, alignItems: 'center', borderWidth: 1, borderColor: colors.separator },
    quickSellText: { ...typography.footnote, color: colors.textPrimary, fontWeight: '600' },
    confirmSellBtn: { backgroundColor: colors.stockRed, paddingVertical: spacing.md, borderRadius: borderRadius.md, alignItems: 'center', minHeight: 50, justifyContent: 'center', marginBottom: spacing.sm },
    confirmSellText: { ...typography.headline, color: '#FFF' },
    cancelBtn: { paddingVertical: spacing.sm, alignItems: 'center' },
    cancelText: { ...typography.subheadline, color: colors.textSecondary },
});
