import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Svg, { Path, Defs, LinearGradient as SvgLinearGradient, Stop, Circle, Line } from 'react-native-svg';
import { colors, typography, spacing, borderRadius } from '../styles/theme';
import { SCREEN_WIDTH } from '../styles/frame';
import { PERIODS, chartPoints } from '../data/quotes';
import { money } from '../logic/trading';

const CHART_WIDTH = SCREEN_WIDTH - spacing.lg * 2;
const CHART_HEIGHT = 200;
const CHART_PADDING_TOP = 20;
const CHART_PADDING_BOTTOM = 10;
const TOOLTIP_WIDTH = 92;

function buildPath(data, width, height) {
    if (!data || data.length === 0) return { linePath: '', areaPath: '' };
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    const stepX = width / (data.length - 1);
    const scaleY = (val) => CHART_PADDING_TOP + (height - CHART_PADDING_TOP - CHART_PADDING_BOTTOM) * (1 - (val - min) / range);

    let linePath = `M 0 ${scaleY(data[0])}`;
    for (let i = 1; i < data.length; i++) {
        const x = i * stepX;
        const y = scaleY(data[i]);
        const prevX = (i - 1) * stepX;
        const prevY = scaleY(data[i - 1]);
        const cpX = (prevX + x) / 2;
        linePath += ` Q ${cpX} ${prevY} ${x} ${y}`;
    }
    const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
    return { linePath, areaPath };
}

// Dips are marks on the 1D chart: [{ index, ... }]
export default function StockChart({ quote, dips = [], onDipPress }) {
    const [period, setPeriod] = useState('1D');
    const [touchData, setTouchData] = useState(null);

    const data = chartPoints(quote, period);
    // Today is measured from yesterday's close, longer periods from where the line starts.
    const start = period === '1D' ? quote.previousClose : data[0];
    const lineColor = quote.price >= start ? colors.stockGreen : colors.stockRed;
    const dipMarkers = period === '1D' ? dips : [];
    const { linePath, areaPath } = buildPath(data, CHART_WIDTH, CHART_HEIGHT);

    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    const stepX = CHART_WIDTH / (data.length - 1);
    const scaleY = (val) => CHART_PADDING_TOP + (CHART_HEIGHT - CHART_PADDING_TOP - CHART_PADDING_BOTTOM) * (1 - (val - min) / range);

    const handleTouch = (evt) => {
        const x = evt.nativeEvent.locationX;
        const index = Math.round((x / CHART_WIDTH) * (data.length - 1));
        const clampedIndex = Math.max(0, Math.min(data.length - 1, index));
        const pointX = clampedIndex * stepX;
        const pointY = scaleY(data[clampedIndex]);
        setTouchData({ x: pointX, y: pointY, price: data[clampedIndex] });
    };

    return (
        <View style={styles.container}>
            <View
                style={[styles.chartContainer, { width: CHART_WIDTH }]}
                onStartShouldSetResponder={() => true}
                onMoveShouldSetResponder={() => true}
                onResponderGrant={handleTouch}
                onResponderMove={handleTouch}
                onResponderRelease={() => setTouchData(null)}
                onResponderTerminate={() => setTouchData(null)}
            >
                <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
                    <Defs>
                        <SvgLinearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                            <Stop offset="0" stopColor={lineColor} stopOpacity="0.35" />
                            <Stop offset="0.6" stopColor={lineColor} stopOpacity="0.08" />
                            <Stop offset="1" stopColor={lineColor} stopOpacity="0" />
                        </SvgLinearGradient>
                    </Defs>
                    <Path d={areaPath} fill="url(#areaGrad)" />
                    <Path d={linePath} stroke={lineColor} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />

                    {/* Scrubber */}
                    {touchData && (
                        <>
                            <Line x1={touchData.x} y1={0} x2={touchData.x} y2={CHART_HEIGHT} stroke={colors.textSecondary} strokeWidth={0.5} strokeDasharray="4,3" />
                            <Circle cx={touchData.x} cy={touchData.y} r={5} fill={lineColor} stroke={colors.background} strokeWidth={2} />
                        </>
                    )}
                </Svg>

                {/* Dip markers - pulsing dots rendered as Views over the SVG */}
                {dipMarkers.map((dip) => {
                    const dx = dip.index * stepX;
                    const dy = scaleY(data[dip.index]);
                    return (
                        <View key={`marker-${dip.index}`} style={[styles.dipMarkerGlow, { left: dx - 12, top: dy - 12 }]} pointerEvents="none">
                            <View style={styles.dipMarkerInner}>
                                <View style={styles.dipMarkerCore} />
                            </View>
                        </View>
                    );
                })}

                {dipMarkers.map((dip) => (
                    <TouchableOpacity
                        key={`tap-${dip.index}`}
                        activeOpacity={0.6}
                        onPress={() => onDipPress(dip)}
                        accessibilityRole="button"
                        accessibilityLabel={dip.headline}
                        style={[styles.dipTouchTarget, { left: dip.index * stepX - 22, top: scaleY(data[dip.index]) - 22 }]}
                    />
                ))}

                {touchData && (
                    <View pointerEvents="none" style={[styles.tooltip, { left: Math.max(0, Math.min(CHART_WIDTH - TOOLTIP_WIDTH, touchData.x - TOOLTIP_WIDTH / 2)) }]}>
                        <Text style={styles.tooltipText}>{money(touchData.price)}</Text>
                    </View>
                )}
            </View>

            {/* Time period selector */}
            <View style={styles.periodRow}>
                {PERIODS.map((name) => (
                    <TouchableOpacity
                        key={name}
                        onPress={() => setPeriod(name)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: period === name }}
                        style={[styles.periodButton, period === name && styles.periodButtonActive]}
                    >
                        <Text style={[styles.periodText, period === name && styles.periodTextActive]}>{name}</Text>
                    </TouchableOpacity>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
    chartContainer: { height: CHART_HEIGHT, position: 'relative', zIndex: 1 },
    tooltip: {
        position: 'absolute', top: -16, width: TOOLTIP_WIDTH, alignItems: 'center',
        backgroundColor: colors.cardBackgroundElevated,
        paddingHorizontal: spacing.sm, paddingVertical: spacing.xs,
        borderRadius: borderRadius.sm,
        zIndex: 50,
    },
    tooltipText: { ...typography.caption1, color: colors.textPrimary, fontWeight: '600' },
    dipTouchTarget: {
        position: 'absolute', width: 44, height: 44,
        zIndex: 100, elevation: 10,
    },
    dipMarkerGlow: {
        position: 'absolute', width: 24, height: 24, borderRadius: 12,
        backgroundColor: 'rgba(167, 139, 250, 0.2)',
        justifyContent: 'center', alignItems: 'center', zIndex: 15,
    },
    dipMarkerInner: {
        width: 14, height: 14, borderRadius: 7,
        backgroundColor: 'rgba(167, 139, 250, 0.4)',
        justifyContent: 'center', alignItems: 'center',
    },
    dipMarkerCore: {
        width: 8, height: 8, borderRadius: 4,
        backgroundColor: colors.aiGlow,
    },
    periodRow: {
        flexDirection: 'row', justifyContent: 'space-between',
        marginTop: spacing.lg, paddingHorizontal: spacing.xs,
    },
    periodButton: {
        paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
        borderRadius: borderRadius.pill,
    },
    periodButtonActive: { backgroundColor: colors.cardBackgroundElevated },
    periodText: { ...typography.footnote, color: colors.textSecondary, fontWeight: '600' },
    periodTextActive: { color: colors.textPrimary },
});
