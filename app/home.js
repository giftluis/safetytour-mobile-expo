import React, { useState, useEffect, useCallback } from 'react';
import {
    StyleSheet,
    View,
    Text,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
    SafeAreaView,
    StatusBar
} from 'react-native';
import { useRouter } from 'expo-router';
import { authApi, tourApi } from '../src/api';
import { Plus, LogOut, ChevronRight, ClipboardList, User as UserIcon, Briefcase } from 'lucide-react-native';
import { format } from 'date-fns';

const VODAFONE_RED = '#E60000';

export default function HomeScreen() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [visits, setVisits] = useState([]);
    const [profile, setProfile] = useState(null);
    const [stats, setStats] = useState({ totalCount: 0 });
    const [error, setError] = useState('');

    const loadData = useCallback(async () => {
        setError('');
        try {
            const [userData, visitsData, statsData] = await Promise.all([
                authApi.getMe(),
                tourApi.listVisits(),
                tourApi.getStats()
            ]);

            setProfile(userData);
            setVisits(visitsData);

            // Calculate total visits for this manager from stats
            const total = (statsData.by_manager || []).reduce((acc, curr) => acc + curr.count, 0);
            setStats({ totalCount: total });
        } catch (err) {
            setError('Could not load data. Please check your connection.');
            console.error(err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const handleLogout = async () => {
        await authApi.logout();
        router.replace('/');
    };

    const onRefresh = () => {
        setRefreshing(true);
        loadData();
    };

    const renderVisitCard = ({ item }) => (
        <TouchableOpacity
            style={styles.card}
            onPress={() => router.push(`/visit/${item.id}`)}
        >
            <View style={styles.cardIconBox}>
                <ClipboardList color={VODAFONE_RED} size={24} />
            </View>
            <View style={styles.cardContent}>
                <Text style={styles.cardTitle}>{item.visit_no}</Text>
                <Text style={styles.cardSubtitle}>{item.visited_area} • {item.manager_name}</Text>
                <Text style={styles.cardDate}>{format(new Date(item.visit_datetime), 'PPP')}</Text>
            </View>
            <View style={styles.cardRight}>
                <View style={[
                    styles.badge,
                    { backgroundColor: item.status === 'Completed' ? '#F0FFF4' : '#EBF8FF' }
                ]}>
                    <Text style={[
                        styles.badgeText,
                        { color: item.status === 'Completed' ? '#38A169' : '#3182CE' }
                    ]}>{item.status}</Text>
                </View>
                <ChevronRight size={20} color="#ccc" />
            </View>
        </TouchableOpacity>
    );

    if (loading) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator color={VODAFONE_RED} size="large" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />

            {/* Premium Header */}
            <View style={styles.header}>
                <SafeAreaView>
                    <View style={styles.headerTop}>
                        <View>
                            <Text style={styles.greeting}>Hello, {profile?.first_name || 'Manager'}</Text>
                            <Text style={styles.headerSubtitle}>HSE Tour Dashboard</Text>
                        </View>
                        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
                            <LogOut color="#fff" size={20} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.statsContainer}>
                        <View style={styles.statBox}>
                            <View style={styles.statIconCircle}>
                                <ClipboardList color="#fff" size={16} />
                            </View>
                            <View>
                                <Text style={styles.statValue}>{stats.totalCount}</Text>
                                <Text style={styles.statLabel}>Total Tours</Text>
                            </View>
                        </View>

                        <View style={styles.statBox}>
                            <View style={styles.statIconCircle}>
                                <Briefcase color="#fff" size={16} />
                            </View>
                            <View>
                                <Text style={styles.statValue} numberOfLines={1}>
                                    {profile?.business_unit || '-'}
                                </Text>
                                <Text style={styles.statLabel}>BU/Region</Text>
                            </View>
                        </View>
                    </View>
                </SafeAreaView>
            </View>

            {/* Visits List */}
            <View style={styles.listContainer}>
                <View style={styles.listHeader}>
                    <Text style={styles.listTitle}>RECENT TOURS</Text>
                    <Text style={styles.listCount}>{visits.length} Found</Text>
                </View>

                {error ? (
                    <Text style={styles.errorText}>{error}</Text>
                ) : (
                    <FlatList
                        data={visits}
                        renderItem={renderVisitCard}
                        keyExtractor={item => item.id.toString()}
                        contentContainerStyle={styles.listContent}
                        refreshControl={
                            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={VODAFONE_RED} />
                        }
                        ListEmptyComponent={
                            <View style={styles.emptyContainer}>
                                <Text style={styles.emptyText}>No safety tours captured yet.</Text>
                            </View>
                        }
                    />
                )}
            </View>

            {/* Action Button */}
            <TouchableOpacity
                style={styles.fab}
                onPress={() => router.push('/new-visit')}
            >
                <Plus color="#fff" size={30} />
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F7F7F7',
    },
    centered: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        backgroundColor: VODAFONE_RED,
        paddingHorizontal: 25,
        paddingBottom: 40,
        borderBottomLeftRadius: 40,
        borderBottomRightRadius: 40,
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 15,
    },
    greeting: {
        color: '#fff',
        fontSize: 24,
        fontWeight: 'bold',
    },
    headerSubtitle: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 14,
        marginTop: 2,
    },
    logoutBtn: {
        width: 45,
        height: 45,
        borderRadius: 22.5,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    statsContainer: {
        flexDirection: 'row',
        marginTop: 30,
        gap: 15,
    },
    statBox: {
        flex: 1,
        backgroundColor: 'rgba(255,255,255,0.15)',
        borderRadius: 20,
        padding: 15,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    statIconCircle: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    statValue: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    statLabel: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 11,
    },
    listContainer: {
        flex: 1,
        marginTop: 10,
    },
    listHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 25,
        paddingVertical: 15,
        alignItems: 'center',
    },
    listTitle: {
        fontSize: 12,
        fontWeight: '800',
        color: '#999',
        letterSpacing: 1.5,
    },
    listCount: {
        fontSize: 12,
        color: '#999',
    },
    listContent: {
        paddingHorizontal: 20,
        paddingBottom: 100,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 15,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#F0F0F0',
    },
    cardIconBox: {
        width: 50,
        height: 50,
        borderRadius: 15,
        backgroundColor: '#FFF5F5',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    cardContent: {
        flex: 1,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333',
    },
    cardSubtitle: {
        fontSize: 13,
        color: '#666',
        marginTop: 2,
    },
    cardDate: {
        fontSize: 11,
        color: '#AAA',
        marginTop: 4,
    },
    cardRight: {
        alignItems: 'flex-end',
        gap: 8,
    },
    badge: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 20,
    },
    badgeText: {
        fontSize: 10,
        fontWeight: 'bold',
    },
    fab: {
        position: 'absolute',
        bottom: 30,
        right: 30,
        width: 65,
        height: 65,
        borderRadius: 32.5,
        backgroundColor: VODAFONE_RED,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 8,
        shadowColor: VODAFONE_RED,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    emptyContainer: {
        padding: 50,
        alignItems: 'center',
    },
    emptyText: {
        color: '#999',
        fontSize: 14,
    },
    errorText: {
        color: VODAFONE_RED,
        textAlign: 'center',
        padding: 20,
    }
});
