import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

const BASE_URL = 'https://adiaphorous-joaquin-bubbly.ngrok-free.dev/api'; // Updated with active ngrok URL

const api = axios.create({
    baseURL: BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use(async (config) => {
    // Don't send token for login requests
    if (config.url === '/auth/login/') {
        return config;
    }

    const token = await SecureStore.getItemAsync('access_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export const authApi = {
    login: async (username, password) => {
        const res = await api.post('/auth/login/', { username, password });
        await SecureStore.setItemAsync('access_token', res.data.access);
        await SecureStore.setItemAsync('refresh_token', res.data.refresh);
        return res.data;
    },
    getMe: async () => {
        const res = await api.get('/auth/me/');
        return res.data;
    },
    getUsers: async () => {
        const res = await api.get('/auth/users/');
        return res.data;
    },
    logout: async () => {
        await SecureStore.deleteItemAsync('access_token');
        await SecureStore.deleteItemAsync('refresh_token');
    },
};

export const tourApi = {
    listVisits: async () => {
        const res = await api.get('/visits/');
        return res.data;
    },
    createVisit: async (data) => {
        const res = await api.post('/visits/', data);
        return res.data;
    },
    patchVisit: async (id, data) => {
        const res = await api.patch(`/visits/${id}/`, data);
        return res.data;
    },
    getVisit: async (id) => {
        const res = await api.get(`/visits/${id}/`);
        return res.data;
    },
    getStats: async () => {
        const res = await api.get('/visits/stats/');
        return res.data;
    },
    createObservation: async (data) => {
        const res = await api.post('/observations/', data);
        return res.data;
    },
    patchObservation: async (id, data) => {
        const res = await api.patch(`/observations/${id}/`, data);
        return res.data;
    },
    uploadPhoto: async (visitId, fileUri) => {
        const formData = new FormData();
        const filename = fileUri.split('/').pop();
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : `image`;

        formData.append('image', {
            uri: fileUri,
            name: filename || 'photo.jpg',
            type: type || 'image/jpeg'
        });
        formData.append('link_type', 'visit');
        formData.append('visit', visitId);

        return await api.post('/attachments/', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
    },
    createAction: async (data) => {
        const res = await api.post('/actions/', data);
        return res.data;
    },
    patchAction: async (id, data) => {
        const res = await api.patch(`/actions/${id}/`, data);
        return res.data;
    },
};

export default api;
