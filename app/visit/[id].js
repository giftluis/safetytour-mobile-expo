import React, { useState, useEffect } from 'react';
import {
    StyleSheet,
    View,
    Text,
    ScrollView,
    Image,
    ActivityIndicator,
    SafeAreaView,
    TouchableOpacity
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { tourApi } from '../../src/api';
import { ChevronLeft, Calendar, User, MapPin, Clipboard, CheckCircle, Clock, AlertCircle, Layout } from 'lucide-react-native';
import { format } from 'date-fns';

const VODAFONE_RED = '#E60000';

const CATEGORY_MAP = {
    'SP': { label: 'Safe Practice', color: '#38A169', bg: '#F0FFF4' },
    'RB': { label: 'At-risk Behavior', color: '#D69E2E', bg: '#FFFAF0' },
    'RC': { label: 'At-risk Condition', color: '#E53E3E', bg: '#FFF5F5' },
};

export default function VisitDetailScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const [visit, setVisit] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const loadVisit = async () => {
            try {
                const data = await tourApi.getVisit(id);
                setVisit(data);
            } catch (err) {
                setError('Could not load visit details.');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        loadVisit();
    }, [id]);

    if (loading) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator color={VODAFONE_RED} size="large" />
            </View>
        );
    }

    if (error || !visit) {
        return (
            <View style={styles.centered}>
                <Text style={styles.errorText}>{error || 'Visit not found'}</Text>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Text style={styles.backBtnText}>Go Back</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const renderInfoRow = (icon, label, value) => (
        <View style={styles.infoRow}>
            <View style={styles.iconCircle}>{icon}</View>
            <View>
                <Text style={styles.infoLabel}>{label}</Text>
                <Text style={styles.infoValue}>{value}</Text>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.safe}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.headerBackBtn}>
                    <ChevronLeft color="#333" size={28} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>HSE Tour Summary</Text>
                <TouchableOpacity
                    onPress={() => router.push({ pathname: '/new-visit', params: { id: visit.id } })}
                    style={styles.headerEditBtn}
                >
                    <Text style={styles.headerEditBtnText}>Edit</Text>
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.container} contentContainerStyle={styles.content}>
                {/* Main Info */}
                <View style={styles.mainCard}>
                    <View style={styles.mainCardHeader}>
                        <Text style={styles.visitNo}>{visit.visit_no}</Text>
                        <View style={[
                            styles.statusBadge,
                            { backgroundColor: visit.status === 'closed' ? '#EDF2F7' : '#FFF5F5' }
                        ]}>
                            <Text style={[
                                styles.statusText,
                                { color: visit.status === 'closed' ? '#4A5568' : VODAFONE_RED }
                            ]}>{visit.status.toUpperCase()}</Text>
                        </View>
                    </View>

                    <View style={styles.divider} />

                    {renderInfoRow(<Calendar size={18} color={VODAFONE_RED} />, 'Date', format(new Date(visit.visit_datetime), 'PPP p'))}
                    {renderInfoRow(<User size={18} color={VODAFONE_RED} />, 'Manager', visit.manager_name)}
                    {renderInfoRow(<MapPin size={18} color={VODAFONE_RED} />, 'Area', visit.visited_area)}
                    {renderInfoRow(<Layout size={18} color={VODAFONE_RED} />, 'Category', visit.area_category)}
                </View>

                {/* Observations Loop */}
                <Text style={styles.sectionTitle}>OBSERVATIONS & FINDINGS</Text>
                {visit.observations && visit.observations.length > 0 ? (
                    visit.observations.map((obs, idx) => {
                        const catInfo = CATEGORY_MAP[obs.category] || { label: obs.category, color: '#333', bg: '#f0f0f0' };
                        return (
                            <View key={obs.id || idx} style={styles.obsCard}>
                                <View style={styles.obsCardHeader}>
                                    <View style={[styles.catBadge, { backgroundColor: catInfo.bg }]}>
                                        <Text style={[styles.catText, { color: catInfo.color }]}>{catInfo.label}</Text>
                                    </View>
                                    <Text style={styles.obsNumber}>#{obs.number}</Text>
                                </View>

                                <Text style={styles.obsContent}>{obs.text}</Text>

                                {/* Linked Actions */}
                                {obs.actions && obs.actions.length > 0 && (
                                    <View style={styles.actionSection}>
                                        <Text style={styles.actionSectionTitle}>ACTIONS REQUIRED</Text>
                                        {obs.actions.map((act, actIdx) => (
                                            <View key={act.id || actIdx} style={styles.actionRow}>
                                                <Clock size={14} color={VODAFONE_RED} style={{ marginTop: 2 }} />
                                                <View style={{ flex: 1 }}>
                                                    <Text style={styles.actionDesc}>{act.description}</Text>
                                                    <Text style={styles.actionMeta}>
                                                        Responsible: {act.responsible_detail?.first_name || act.responsible_detail?.username || 'Unassigned'}
                                                        {act.due_immediate && <Text style={styles.urgentText}> • URGENT</Text>}
                                                    </Text>
                                                </View>
                                            </View>
                                        ))}
                                    </View>
                                )}
                            </View>
                        );
                    })
                ) : (
                    <View style={styles.emptyBox}>
                        <Text style={styles.emptyText}>No observations recorded.</Text>
                    </View>
                )}

                {/* Preparation */}
                <Text style={styles.sectionTitle}>PREPARATION</Text>
                <View style={styles.contentCard}>
                    {[
                        { label: 'Read previous tour issues', value: visit.prep_previous_read },
                        { label: 'Defined the scope', value: visit.prep_scope_defined },
                        { label: 'Considered risks', value: visit.prep_risks_considered },
                        { label: 'Checked equipment', value: visit.prep_checked_equip },
                    ].map((item, idx) => (
                        <View key={idx} style={styles.checkRow}>
                            <CheckCircle size={18} color={item.value ? '#38A169' : '#EEE'} />
                            <Text style={[styles.checkLabel, !item.value && styles.checkLabelDisabled]}>
                                {item.label}
                            </Text>
                        </View>
                    ))}
                    {visit.prep_other_comments && (
                        <View style={styles.otherPrep}>
                            <Text style={styles.otherPrepTitle}>Other Comments:</Text>
                            <Text style={styles.otherPrepText}>{visit.prep_other_comments}</Text>
                        </View>
                    )}
                </View>

                {/* Photos */}
                {visit.attachments && visit.attachments.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>ATTACHMENTS ({visit.attachments.length})</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.photoScroll}>
                            {visit.attachments.map((att, idx) => (
                                <View key={att.id || idx}>
                                    <Image
                                        source={{ uri: att.image_url.replace('localhost', 'adiaphorous-joaquin-bubbly.ngrok-free.dev') }}
                                        style={styles.visitPhoto}
                                    />
                                    {att.caption && <Text style={styles.photoCaption}>{att.caption}</Text>}
                                </View>
                            ))}
                        </ScrollView>
                    </View>
                )}

                <View style={{ height: 60 }} />
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: '#fff' },
    container: { flex: 1, backgroundColor: '#F7F7F7' },
    content: { padding: 20 },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#eee', backgroundColor: '#fff'
    },
    headerBackBtn: { paddingHorizontal: 15 },
    headerEditBtn: { paddingHorizontal: 15 },
    headerEditBtnText: { color: VODAFONE_RED, fontWeight: 'bold' },
    headerTitle: { fontSize: 18, fontWeight: 'bold' },
    mainCard: {
        backgroundColor: '#fff', borderRadius: 25, padding: 25, elevation: 3, marginBottom: 25
    },
    mainCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    visitNo: { fontSize: 22, fontWeight: 'bold' },
    statusBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
    statusText: { fontSize: 10, fontWeight: '800' },
    divider: { height: 1, backgroundColor: '#F0F0F0', marginBottom: 20 },
    infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 15, gap: 15 },
    iconCircle: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFF5F5', justifyContent: 'center', alignItems: 'center' },
    infoLabel: { fontSize: 10, color: '#999', fontWeight: 'bold' },
    infoValue: { fontSize: 15, color: '#444' },

    sectionTitle: { fontSize: 12, fontWeight: '800', color: '#888', letterSpacing: 1.5, marginBottom: 12, marginTop: 10 },
    obsCard: { backgroundColor: '#fff', borderRadius: 20, padding: 20, marginBottom: 15, elevation: 2 },
    obsCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    catBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
    catText: { fontSize: 10, fontWeight: 'bold' },
    obsNumber: { fontSize: 10, color: '#BBB', fontWeight: 'bold' },
    obsContent: { fontSize: 15, color: '#444', lineHeight: 22 },

    actionSection: { marginTop: 15, paddingTop: 15, borderTopWidth: 1, borderTopColor: '#F7F7F7' },
    actionSectionTitle: { fontSize: 10, fontWeight: 'bold', color: '#BBB', marginBottom: 10 },
    actionRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
    actionDesc: { fontSize: 14, color: '#333', fontWeight: '500' },
    actionMeta: { fontSize: 11, color: '#888', marginTop: 2 },
    urgentText: { color: VODAFONE_RED, fontWeight: 'bold' },

    contentCard: { backgroundColor: '#fff', borderRadius: 20, padding: 20, elevation: 1, marginBottom: 25 },
    checkRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 12 },
    checkLabel: { fontSize: 14, color: '#444' },
    checkLabelDisabled: { color: '#EEE' },
    otherPrep: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F5F5F5' },
    otherPrepTitle: { fontSize: 11, fontWeight: 'bold', color: '#999' },
    otherPrepText: { fontSize: 14, color: '#444', marginTop: 2 },

    photoScroll: { flexDirection: 'row' },
    visitPhoto: { width: 180, height: 180, borderRadius: 20, marginRight: 15 },
    photoCaption: { fontSize: 11, color: '#999', marginTop: 5, textAlign: 'center' },

    emptyBox: { padding: 30, alignItems: 'center' },
    emptyText: { color: '#999', fontSize: 13 },
    errorText: { color: VODAFONE_RED, marginBottom: 20 },
    backBtn: { padding: 10 },
    backBtnText: { color: VODAFONE_RED, fontWeight: 'bold' }
});
