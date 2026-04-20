import React, { useState, useEffect, useCallback } from 'react';
import {
    StyleSheet,
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    Switch,
    Image,
    Alert,
    Modal,
    FlatList
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { tourApi, authApi } from '../src/api';
import {
    Camera,
    Trash2,
    PlusCircle,
    X,
    CheckSquare,
    FileText,
    MapPin,
    Clipboard,
    User as UserIcon,
    ChevronDown,
    Search,
    AlertCircle,
    Calendar as CalendarIcon,
    Clock
} from 'lucide-react-native';
import { addDays, format } from 'date-fns';

const VODAFONE_RED = '#E60000';

const CATEGORIES = [
    { label: 'Safe Practice', value: 'SP' },
    { label: 'At-risk Behavior', value: 'RB' },
    { label: 'At-risk Condition', value: 'RC' },
];

const ACTION_TYPES = [
    { label: 'Fix', value: 'F' },
    { label: 'Corrective Action', value: 'CA' },
    { label: 'Preventive Action', value: 'PA' },
];

const AREA_CATEGORIES = [
    'Network Sites',
    'Data Centre',
    'Transmissions',
    'Network Other',
    'Office',
    'Warehouses',
    'Retail & Trade',
    'Events',
    'Fleet',
    'Other'
];

export default function NewVisitScreen() {
    const router = useRouter();
    const { id } = useLocalSearchParams();
    const isEdit = !!id;

    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState('');
    const [success, setSuccess] = useState('');

    // Form State
    const [visitNo, setVisitNo] = useState(`VT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
    const [manager, setManager] = useState('');
    const [area, setArea] = useState('');
    const [areaCategory, setAreaCategory] = useState('Other');
    const [theme, setTheme] = useState('');

    // Checklist
    const [p1, setP1] = useState(false);
    const [p2, setP2] = useState(false);
    const [p3, setP3] = useState(false);
    const [p4, setP4] = useState(false);
    const [otherComments, setOtherComments] = useState('');

    // Incremental Observations
    const [observations, setObservations] = useState([
        { text: '', category: 'SP', actions: [] }
    ]);

    // Data for Selectors
    const [users, setUsers] = useState([]);
    const [showUserModal, setShowUserModal] = useState(false);
    const [activeActionIndex, setActiveActionIndex] = useState(null); // {obsIndex, actionIndex}
    const [userSearchText, setUserSearchText] = useState('');

    // Photos
    const [photos, setPhotos] = useState([]);

    // UI State for Area Category Selector
    const [showAreaModal, setShowAreaModal] = useState(false);

    // Date Picker State
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [activePickerTarget, setActivePickerTarget] = useState(null); // {obsIndex, actionIndex}

    useEffect(() => {
        const initForm = async () => {
            setBusy(true);
            try {
                const [me, allUsers] = await Promise.all([
                    authApi.getMe(),
                    authApi.getUsers()
                ]);

                setUsers(allUsers);

                if (isEdit) {
                    const v = await tourApi.getVisit(id);
                    setVisitNo(v.visit_no);
                    setManager(v.manager_name);
                    setArea(v.visited_area);
                    setAreaCategory(v.area_category || 'Other');
                    setTheme(v.theme || '');
                    setP1(v.prep_previous_read);
                    setP2(v.prep_scope_defined);
                    setP3(v.prep_risks_considered);
                    setP4(v.prep_checked_equip);
                    setOtherComments(v.prep_other_comments || '');

                    // Transform observations
                    if (v.observations && v.observations.length > 0) {
                        setObservations(v.observations.map(obs => ({
                            id: obs.id,
                            text: obs.text,
                            category: obs.category,
                            actions: obs.actions.map(act => ({
                                id: act.id,
                                description: act.description,
                                action_type: act.action_type,
                                responsible: act.responsible_detail,
                                due_immediate: act.due_immediate,
                                due_date: act.due_date,
                                timeline: null
                            }))
                        })));
                    }
                } else {
                    const fullName = me.first_name || me.last_name
                        ? `${me.first_name} ${me.last_name}`.trim()
                        : me.username;
                    setManager(fullName);
                }
            } catch (e) {
                console.error('Failed to init form', e);
                setErr('Failed to load data.');
            } finally {
                setBusy(false);
            }
        };
        initForm();
    }, [id, isEdit]);

    const pickImage = async () => {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permission Denied', 'Camera access is required to take photos.');
            return;
        }

        const result = await ImagePicker.launchCameraAsync({
            quality: 0.7,
            allowsEditing: false,
        });

        if (!result.canceled) {
            setPhotos([...photos, result.assets[0].uri]);
        }
    };

    const addObservation = () => {
        setObservations([...observations, { text: '', category: 'SP', actions: [] }]);
    };

    const updateObservation = (index, field, value) => {
        const newObs = [...observations];
        newObs[index][field] = value;
        setObservations(newObs);
    };

    const removeObservation = (index) => {
        if (observations.length > 1) {
            setObservations(observations.filter((_, i) => i !== index));
        }
    };

    const addActionToObs = (obsIndex) => {
        const newObs = [...observations];
        newObs[obsIndex].actions.push({
            description: '',
            action_type: 'F',
            responsible: null,
            due_immediate: false,
            due_date: format(addDays(new Date(), 7), 'yyyy-MM-dd'),
        });
        setObservations(newObs);
    };

    const updateActionInObs = (obsIndex, actionIndex, field, value) => {
        const newObs = [...observations];
        newObs[obsIndex].actions[actionIndex][field] = value;

        if (field === 'due_immediate' && value === true) {
            newObs[obsIndex].actions[actionIndex].due_date = null;
        } else if (field === 'due_immediate' && value === false) {
            newObs[obsIndex].actions[actionIndex].due_date = format(addDays(new Date(), 7), 'yyyy-MM-dd');
        }

        setObservations(newObs);
    };

    const onDateChange = (event, selectedDate) => {
        setShowDatePicker(false);
        if (selectedDate && activePickerTarget) {
            const dateStr = format(selectedDate, 'yyyy-MM-dd');
            updateActionInObs(activePickerTarget.obsIndex, activePickerTarget.actionIndex, 'due_date', dateStr);
        }
    };

    const removeActionFromObs = (obsIndex, actionIndex) => {
        const newObs = [...observations];
        newObs[obsIndex].actions = newObs[obsIndex].actions.filter((_, i) => i !== actionIndex);
        setObservations(newObs);
    };

    const openUserSelector = (obsIndex, actionIndex) => {
        setActiveActionIndex({ obsIndex, actionIndex });
        setShowUserModal(true);
        setUserSearchText('');
    };

    const selectUser = (user) => {
        if (activeActionIndex) {
            updateActionInObs(activeActionIndex.obsIndex, activeActionIndex.actionIndex, 'responsible', user);
        }
        setShowUserModal(false);
    };

    const filteredUsers = users.filter(u =>
        (u.first_name + ' ' + u.last_name + u.username).toLowerCase().includes(userSearchText.toLowerCase())
    );

    const handleSave = async () => {
        if (!area) {
            setErr('Visited Area is required.');
            return;
        }

        setBusy(true);
        setErr('');
        try {
            // 1. Create or Update Visit
            const visitPayload = {
                visit_no: visitNo,
                manager_name: manager,
                visited_area: area,
                area_category: areaCategory,
                theme: theme,
                prep_previous_read: p1,
                prep_scope_defined: p2,
                prep_risks_considered: p3,
                prep_checked_equip: p4,
                prep_other_comments: otherComments,
                prep_other: !!otherComments,
                status: 'submitted'
            };

            if (!isEdit) {
                visitPayload.visit_datetime = new Date().toISOString();
            }

            let visit;
            try {
                if (isEdit) {
                    visit = await tourApi.patchVisit(id, visitPayload);
                } else {
                    visit = await tourApi.createVisit(visitPayload);
                }
            } catch (e) {
                throw new Error(`Failed to save visit: ${e.response?.data?.detail || e.message}`);
            }

            const visitId = visit.id;

            // 2. Create/Update Observations and Actions
            // For simplicity, we handle creation. If it's an edit, the backend might handle it, 
            // but for now let's ensure we only create NEW ones if they didn't have an ID, or skip if already exist.
            // In a better flow, we'd sync them individually.
            for (let i = 0; i < observations.length; i++) {
                const obsData = observations[i];
                if (obsData.text.trim()) {
                    try {
                        let obs;
                        if (obsData.id) {
                            // Update existing obs
                            obs = await tourApi.patchObservation(obsData.id, {
                                text: obsData.text,
                                category: obsData.category
                            });
                        } else {
                            // Create new obs
                            obs = await tourApi.createObservation({
                                visit: visitId,
                                number: i + 1,
                                text: obsData.text,
                                category: obsData.category
                            });
                        }
                        const obsId = obs.id;

                        // Create linked actions
                        for (const actionData of obsData.actions) {
                            if (actionData.description.trim()) {
                                if (actionData.id) {
                                    await tourApi.patchAction(actionData.id, {
                                        description: actionData.description,
                                        action_type: actionData.action_type,
                                        responsible: actionData.responsible?.id,
                                        due_immediate: actionData.due_immediate,
                                        due_date: actionData.due_date
                                    });
                                } else {
                                    await tourApi.createAction({
                                        observation: obsId,
                                        description: actionData.description,
                                        action_type: actionData.action_type,
                                        responsible: actionData.responsible?.id,
                                        due_immediate: actionData.due_immediate,
                                        due_date: actionData.due_date
                                    });
                                }
                            }
                        }
                    } catch (e) {
                        throw new Error(`Error in observation #${i + 1}: ${e.response?.data?.detail || e.message}`);
                    }
                }
            }

            // 3. Upload Photos (only new ones)
            // Note: Currently we don't track which photos are new, so it might re-upload.
            // In production we'd filter by already uploaded photos.
            for (const uri of photos) {
                if (!uri.startsWith('http')) { // Only upload local URIs
                    try {
                        await tourApi.uploadPhoto(visitId, uri);
                    } catch (e) {
                        console.warn('Photo upload failed but continuing...', e);
                    }
                }
            }

            Alert.alert(
                isEdit ? 'Update Successful' : 'Submission Successful',
                `HSE Tour ${isEdit ? 'updated' : 'submitted'} successfully!\nReference: ${visitNo}`,
                [
                    { text: 'OK', onPress: () => router.replace('/home') }
                ]
            );
        } catch (e) {
            setErr(e.message || 'Failed to save visit.');
        } finally {
            setBusy(false);
        }
    };

    const renderSectionHeader = (title, icon) => (
        <View style={styles.sectionHeader}>
            {icon}
            <Text style={styles.sectionTitle}>{title}</Text>
        </View>
    );

    return (
        <SafeAreaView style={styles.safe}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <X color="#333" size={24} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Capture HSE Tour</Text>
                <View style={{ width: 44 }} />
            </View>

            <ScrollView style={styles.container} contentContainerStyle={styles.content}>
                {err ? (
                    <View style={styles.errorBox}>
                        <AlertCircle color="#C53030" size={20} />
                        <Text style={styles.errorText}>{err}</Text>
                    </View>
                ) : null}

                {success ? (
                    <View style={styles.successBox}>
                        <CheckSquare color="#38A169" size={20} />
                        <Text style={styles.successText}>{success}</Text>
                    </View>
                ) : null}

                {isEdit && (
                    <View style={styles.infoBanner}>
                        <AlertCircle color="#3182CE" size={18} />
                        <Text style={styles.infoBannerText}>Editing existing HSE Tour</Text>
                    </View>
                )}

                {/* Visit Details */}
                {renderSectionHeader('VISIT DETAILS', <Clipboard size={18} color="#666" />)}
                <View style={styles.card}>
                    <Text style={styles.inputLabel}>Visit Number</Text>
                    <TextInput style={styles.input} value={visitNo} onChangeText={setVisitNo} />

                    <Text style={styles.inputLabel}>Manager Name (Auth)</Text>
                    <View style={[styles.input, styles.disabledInput]}>
                        <Text style={{ color: '#888' }}>{manager || 'Loading...'}</Text>
                    </View>

                    <Text style={styles.inputLabel}>Visited Area *</Text>
                    <TextInput style={styles.input} value={area} onChangeText={setArea} placeholder="e.g. Matola Office" />

                    <Text style={styles.inputLabel}>Area Category *</Text>
                    <TouchableOpacity
                        style={styles.pickerTrigger}
                        onPress={() => setShowAreaModal(true)}
                    >
                        <Text style={styles.pickerTriggerText}>{areaCategory}</Text>
                        <ChevronDown size={20} color="#666" />
                    </TouchableOpacity>
                </View>

                {/* Area Category Modal */}
                <Modal visible={showAreaModal} animationType="fade" transparent={true}>
                    <TouchableOpacity
                        style={styles.modalOverlay}
                        activeOpacity={1}
                        onPress={() => setShowAreaModal(false)}
                    >
                        <View style={styles.selectModalContent}>
                            <Text style={styles.modalTitle}>Select Area Category</Text>
                            {AREA_CATEGORIES.map(cat => (
                                <TouchableOpacity
                                    key={cat}
                                    style={styles.selectItem}
                                    onPress={() => {
                                        setAreaCategory(cat);
                                        setShowAreaModal(false);
                                    }}
                                >
                                    <Text style={[
                                        styles.selectItemText,
                                        areaCategory === cat && styles.selectItemTextActive
                                    ]}>{cat}</Text>
                                    {areaCategory === cat && <CheckSquare size={18} color={VODAFONE_RED} />}
                                </TouchableOpacity>
                            ))}
                        </View>
                    </TouchableOpacity>
                </Modal>

                {/* Prep Checklist */}
                {renderSectionHeader('PREPARATION CHECKLIST', <CheckSquare size={18} color="#666" />)}
                <View style={styles.card}>
                    {[
                        { label: 'Read previous tour issues', val: p1, set: setP1 },
                        { label: 'Defined the scope', val: p2, set: setP2 },
                        { label: 'Considered risks', val: p3, set: setP3 },
                        { label: 'Checked equipment', val: p4, set: setP4 },
                    ].map((item, idx) => (
                        <TouchableOpacity
                            key={idx}
                            style={styles.checkLine}
                            onPress={() => item.set(!item.val)}
                        >
                            <Text style={styles.checkLabel}>{item.label}</Text>
                            <Switch
                                value={item.val}
                                onValueChange={item.set}
                                trackColor={{ true: VODAFONE_RED }}
                                ios_backgroundColor="#eee"
                            />
                        </TouchableOpacity>
                    ))}
                    <TextInput
                        style={[styles.input, { height: 60, marginTop: 15 }]}
                        value={otherComments}
                        onChangeText={setOtherComments}
                        placeholder="Other preparation comments..."
                        multiline
                    />
                </View>

                {/* Incremental Observations */}
                {renderSectionHeader('OBSERVATIONS', <FileText size={18} color="#666" />)}
                {observations.map((obs, obsIdx) => (
                    <View key={obsIdx} style={styles.obsCard}>
                        <View style={styles.obsHeader}>
                            <Text style={styles.obsHeaderTitle}>Observation #{obsIdx + 1}</Text>
                            <TouchableOpacity onPress={() => removeObservation(obsIdx)}>
                                <Trash2 color="#999" size={18} />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.categoryRow}>
                            {CATEGORIES.map(cat => (
                                <TouchableOpacity
                                    key={cat.value}
                                    style={[
                                        styles.catBtn,
                                        obs.category === cat.value && styles.catBtnActive
                                    ]}
                                    onPress={() => updateObservation(obsIdx, 'category', cat.value)}
                                >
                                    <Text style={[
                                        styles.catText,
                                        obs.category === cat.value && styles.catTextActive
                                    ]}>{cat.label}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <TextInput
                            style={[styles.input, { height: 80, marginVertical: 10 }]}
                            value={obs.text}
                            onChangeText={(v) => updateObservation(obsIdx, 'text', v)}
                            placeholder="What did you see?"
                            multiline
                        />

                        {/* Actions linked to this Observation */}
                        <Text style={styles.subLabel}>ACTIONS FOR THIS OBSERVATION</Text>
                        {obs.actions.map((act, actIdx) => (
                            <View key={actIdx} style={styles.actionItem}>
                                <View style={styles.actionLine}>
                                    <TextInput
                                        style={[styles.input, { flex: 1, height: 45 }]}
                                        value={act.description}
                                        onChangeText={(v) => updateActionInObs(obsIdx, actIdx, 'description', v)}
                                        placeholder="Action Description"
                                    />
                                    <TouchableOpacity onPress={() => removeActionFromObs(obsIdx, actIdx)} style={{ padding: 10 }}>
                                        <X color="#999" size={16} />
                                    </TouchableOpacity>
                                </View>

                                <View style={styles.actionDetails}>
                                    <TouchableOpacity
                                        style={styles.userPicker}
                                        onPress={() => openUserSelector(obsIdx, actIdx)}
                                    >
                                        <UserIcon size={14} color={VODAFONE_RED} />
                                        <Text style={styles.userPickerText} numberOfLines={1}>
                                            {act.responsible ? (act.responsible.first_name || act.responsible.username) : 'Select Responsible'}
                                        </Text>
                                        <ChevronDown size={14} color="#666" />
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={[styles.datePickerBtn, act.due_immediate && styles.disabledBtn]}
                                        onPress={() => {
                                            if (!act.due_immediate) {
                                                setActivePickerTarget({ obsIndex: obsIdx, actionIndex: actIdx });
                                                setShowDatePicker(true);
                                            }
                                        }}
                                        disabled={act.due_immediate}
                                    >
                                        <CalendarIcon size={14} color={act.due_immediate ? '#AAA' : VODAFONE_RED} />
                                        <Text style={[styles.datePickerText, act.due_immediate && styles.disabledText]}>
                                            {act.due_date ? format(new Date(act.due_date), 'MMM d, yyyy') : 'Pick Date'}
                                        </Text>
                                    </TouchableOpacity>

                                    <View style={styles.immediateToggle}>
                                        <Text style={styles.immediateLabel}>Immediate</Text>
                                        <Switch
                                            value={act.due_immediate}
                                            onValueChange={(v) => updateActionInObs(obsIdx, actIdx, 'due_immediate', v)}
                                            trackColor={{ true: VODAFONE_RED }}
                                            scaleX={0.8} scaleY={0.8}
                                        />
                                    </View>
                                </View>
                            </View>
                        ))}

                        <TouchableOpacity style={styles.addActBtn} onPress={() => addActionToObs(obsIdx)}>
                            <PlusCircle color={VODAFONE_RED} size={16} />
                            <Text style={styles.addActText}>ADD ACTION</Text>
                        </TouchableOpacity>
                    </View>
                ))}

                <TouchableOpacity style={styles.outlineBtn} onPress={addObservation}>
                    <PlusCircle color={VODAFONE_RED} size={20} />
                    <Text style={styles.outlineBtnText}>NEW OBSERVATION</Text>
                </TouchableOpacity>

                {/* Photos */}
                {renderSectionHeader('PHOTOS', <Camera size={18} color="#666" />)}
                <View style={styles.photoContainer}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        {photos.map((uri, idx) => (
                            <View key={idx} style={styles.photoBox}>
                                <Image source={{ uri }} style={styles.photoImg} />
                                <TouchableOpacity style={styles.photoDel} onPress={() => setPhotos(photos.filter((_, i) => i !== idx))}>
                                    <X color="#fff" size={12} />
                                </TouchableOpacity>
                            </View>
                        ))}
                        <TouchableOpacity style={styles.addPhoto} onPress={pickImage}>
                            <Camera color={VODAFONE_RED} size={24} />
                            <Text style={styles.addPhotoText}>Add Photo</Text>
                        </TouchableOpacity>
                    </ScrollView>
                </View>

                <TouchableOpacity
                    style={[styles.submitBtn, busy && styles.submitBtnDisabled]}
                    onPress={handleSave}
                    disabled={busy}
                >
                    {busy ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.submitBtnText}>SUBMIT COMPLETE HSE TOUR</Text>
                    )}
                </TouchableOpacity>

                <View style={{ height: 60 }} />
            </ScrollView>

            {showDatePicker && (
                <DateTimePicker
                    value={activePickerTarget && observations[activePickerTarget.obsIndex].actions[activePickerTarget.actionIndex].due_date
                        ? new Date(observations[activePickerTarget.obsIndex].actions[activePickerTarget.actionIndex].due_date)
                        : new Date()}
                    mode="date"
                    display="default"
                    onChange={onDateChange}
                    minimumDate={new Date()}
                />
            )}

            {/* User Selector Modal */}
            <Modal visible={showUserModal} animationType="slide" transparent={true}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Select Responsible</Text>
                            <TouchableOpacity onPress={() => setShowUserModal(false)}>
                                <X color="#333" size={24} />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.searchBox}>
                            <Search size={18} color="#999" />
                            <TextInput
                                style={styles.searchInput}
                                placeholder="Search staff..."
                                value={userSearchText}
                                onChangeText={setUserSearchText}
                            />
                        </View>

                        <FlatList
                            data={filteredUsers}
                            keyExtractor={item => item.id.toString()}
                            renderItem={({ item }) => (
                                <TouchableOpacity style={styles.userItem} onPress={() => selectUser(item)}>
                                    <View style={styles.userAvatar}>
                                        <Text style={styles.avatarText}>{(item.first_name || item.username)[0]}</Text>
                                    </View>
                                    <View>
                                        <Text style={styles.userName}>{item.first_name} {item.last_name}</Text>
                                        <Text style={styles.userRole}>{item.username} • {item.region || 'HQ'}</Text>
                                    </View>
                                </TouchableOpacity>
                            )}
                            ListEmptyComponent={<Text style={styles.emptySearch}>No users found.</Text>}
                        />
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: '#fff' },
    container: { flex: 1, backgroundColor: '#F7F7F7' },
    content: { paddingBottom: 40 },
    header: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        padding: 20, borderBottomWidth: 1, borderBottomColor: '#eee', backgroundColor: '#fff'
    },
    headerTitle: { fontSize: 18, fontWeight: 'bold' },
    backBtn: { padding: 5 },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginTop: 25, marginBottom: 10, gap: 10 },
    sectionTitle: { fontSize: 12, fontWeight: '800', color: '#888', letterSpacing: 1.2 },
    card: { backgroundColor: '#fff', marginHorizontal: 20, borderRadius: 15, padding: 20, elevation: 1 },
    inputLabel: { fontSize: 13, color: '#777', marginBottom: 5, marginTop: 10 },
    input: { backgroundColor: '#F9F9F9', borderWidth: 1, borderColor: '#EEE', borderRadius: 10, padding: 12, fontSize: 15 },
    disabledInput: { justifyContent: 'center', backgroundColor: '#F0F0F0' },
    pickerTrigger: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#F9F9F9',
        borderWidth: 1,
        borderColor: '#EEE',
        borderRadius: 10,
        padding: 12,
    },
    pickerTriggerText: { fontSize: 15, color: '#333' },
    checkLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
    checkLabel: { fontSize: 14, color: '#444' },

    obsCard: { backgroundColor: '#fff', marginHorizontal: 20, borderRadius: 15, padding: 20, marginBottom: 15, elevation: 2 },
    obsHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
    obsHeaderTitle: { fontWeight: 'bold', fontSize: 15, color: VODAFONE_RED },
    categoryRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
    catBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: '#EEE', alignItems: 'center' },
    catBtnActive: { borderColor: VODAFONE_RED, backgroundColor: '#FFF5F5' },
    catText: { fontSize: 11, color: '#999' },
    catTextActive: { color: VODAFONE_RED, fontWeight: 'bold' },

    subLabel: { fontSize: 11, fontWeight: 'bold', color: '#AAA', marginVertical: 10 },
    actionItem: { backgroundColor: '#FDFDFD', borderRadius: 10, padding: 10, marginBottom: 10, borderWidth: 1, borderColor: '#F0F0F0' },
    actionLine: { flexDirection: 'row', gap: 5, alignItems: 'center' },
    actionDetails: { flexDirection: 'row', marginTop: 10, gap: 10, alignItems: 'center' },
    userPicker: { flex: 1.5, flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5F5F5', padding: 8, borderRadius: 8, gap: 5 },
    userPickerText: { fontSize: 11, color: '#444', flex: 1 },
    datePickerBtn: { flex: 1, flexDirection: 'row', backgroundColor: '#F5F5F5', padding: 8, borderRadius: 8, alignItems: 'center', justifyContent: 'center', gap: 5 },
    datePickerText: { fontSize: 11, color: VODAFONE_RED, fontWeight: 'bold' },
    disabledBtn: { backgroundColor: '#F0F0F0', borderColor: '#EEE' },
    disabledText: { color: '#AAA' },
    immediateToggle: { flexDirection: 'row', alignItems: 'center', gap: 5, marginLeft: 'auto' },
    immediateLabel: { fontSize: 11, color: '#666' },
    addActBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', padding: 5, marginTop: 5 },
    addActText: { fontSize: 12, fontWeight: 'bold', color: VODAFONE_RED },

    outlineBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginHorizontal: 20, padding: 15, borderWidth: 1, borderColor: VODAFONE_RED, borderRadius: 15, gap: 10, marginBottom: 20 },
    outlineBtnText: { color: VODAFONE_RED, fontWeight: 'bold' },

    photoContainer: { paddingHorizontal: 20 },
    photoBox: { position: 'relative', marginRight: 10 },
    photoImg: { width: 80, height: 80, borderRadius: 10 },
    photoDel: { position: 'absolute', top: -5, right: -5, backgroundColor: 'rgba(0,0,0,0.5)', width: 20, height: 20, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
    addPhoto: { width: 80, height: 80, borderRadius: 10, borderWidth: 1, borderColor: VODAFONE_RED, borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF5F5' },
    addPhotoText: { fontSize: 10, color: VODAFONE_RED, marginTop: 5 },

    submitBtn: { backgroundColor: VODAFONE_RED, margin: 20, padding: 20, borderRadius: 15, alignItems: 'center', elevation: 5 },
    submitBtnDisabled: { opacity: 0.6 },
    submitBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },

    errorBox: { backgroundColor: '#FFF5F5', marginHorizontal: 20, padding: 15, borderRadius: 12, flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 15 },
    errorText: { color: '#C53030', flex: 1, fontSize: 13 },
    successBox: { backgroundColor: '#F0FFF4', marginHorizontal: 20, padding: 15, borderRadius: 12, flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 15 },
    successText: { color: '#38A169', flex: 1, fontSize: 13, fontWeight: 'bold' },

    infoBanner: { backgroundColor: '#EBF8FF', marginHorizontal: 20, padding: 12, borderRadius: 12, flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 15 },
    infoBannerText: { color: '#3182CE', fontSize: 13, fontWeight: 'bold' },

    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
    modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 30, borderTopRightRadius: 30, height: '80%', padding: 25 },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    modalTitle: { fontSize: 20, fontWeight: 'bold' },
    searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5F5F5', padding: 12, borderRadius: 15, gap: 10, marginBottom: 20 },
    searchInput: { flex: 1, fontSize: 16 },
    userItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#F0F0F0', gap: 15 },
    userAvatar: { width: 45, height: 45, borderRadius: 22.5, backgroundColor: VODAFONE_RED, justifyContent: 'center', alignItems: 'center' },
    avatarText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
    userName: { fontSize: 16, fontWeight: 'bold', color: '#333' },
    userRole: { fontSize: 12, color: '#888', marginTop: 2 },
    emptySearch: { textAlign: 'center', color: '#999', marginTop: 50 },

    selectModalContent: {
        backgroundColor: '#fff',
        marginHorizontal: 20,
        borderRadius: 20,
        padding: 20,
        maxHeight: '80%',
    },
    selectItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    selectItemText: { fontSize: 16, color: '#444' },
    selectItemTextActive: { color: VODAFONE_RED, fontWeight: 'bold' },
});
