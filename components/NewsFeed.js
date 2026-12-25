import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, typography, spacing, borderRadius } from '../styles/theme';

function NewsCard({ item, onSelect }) {
    const [open, setOpen] = useState(false);
    return (
        <TouchableOpacity activeOpacity={0.6} style={styles.card} onPress={() => setOpen(!open)}
            accessibilityRole="button" accessibilityState={{ expanded: open }}>
            <View style={styles.cardContent}>
                <View style={styles.sourceRow}>
                    <View style={styles.sourceLeft}>
                        <Text style={styles.sourceName}>{item.source}</Text>
                    </View>
                    <Text style={styles.timestamp}>{item.timestamp}</Text>
                </View>
                <Text style={styles.headline}>{item.headline}</Text>
                <Text style={styles.summary} numberOfLines={open ? undefined : 2}>{item.summary}</Text>
                <View style={styles.tagRow}>
                    <TouchableOpacity style={styles.tag} onPress={() => onSelect(item.ticker)} accessibilityRole="button" accessibilityLabel={`Open ${item.ticker}`}>
                        <Text style={styles.tagText}>{item.ticker}</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </TouchableOpacity>
    );
}

export default function NewsFeed({ title, items, onSelect }) {
    return (
        <View style={styles.container}>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{title}</Text>
            </View>
            <View style={styles.headerSeparator} />
            {items.length === 0 && <Text style={[styles.summary, styles.card]}>Nothing right now.</Text>}
            {items.map((item, index) => (
                <React.Fragment key={item.id}>
                    <NewsCard item={item} onSelect={onSelect} />
                    {index < items.length - 1 && <View style={styles.separator} />}
                </React.Fragment>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { paddingTop: spacing.xl },
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.lg, marginBottom: spacing.md },
    sectionTitle: { ...typography.title2, color: colors.textPrimary },
    headerSeparator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.separator, marginHorizontal: spacing.lg, marginBottom: spacing.xs },
    card: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
    cardContent: { flex: 1 },
    sourceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
    sourceLeft: { flexDirection: 'row', alignItems: 'center' },
    sourceName: { ...typography.caption1, color: colors.textSecondary, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
    timestamp: { ...typography.caption1, color: colors.textTertiary },
    headline: { ...typography.headline, color: colors.textPrimary, marginBottom: spacing.xs, lineHeight: 22 },
    summary: { ...typography.subheadline, color: colors.textSecondary, lineHeight: 20, marginBottom: spacing.sm },
    tagRow: { flexDirection: 'row', alignItems: 'center' },
    tag: { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: borderRadius.sm, backgroundColor: colors.cardBackground },
    tagText: { ...typography.caption2, color: colors.textSecondary, fontWeight: '600' },
    separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.separator, marginLeft: spacing.lg },
});
