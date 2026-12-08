import api from "./api";

export async function getAdminAccess(signal) {
    const { data } = await api.get("/admin/access/", { signal });
    return data;
}

export async function getAdminPermissions(signal) {
    const { data } = await api.get("/admin/permissions/", { signal });
    return data;
}

export async function getAdminUsers(params, signal) {
    const { data } = await api.get("/admin/users/", { params, signal });
    return data;
}

export async function createAdminUser(userData) {
    const { data } = await api.post("/admin/users/", userData);
    return data;
}

export async function updateAdminUser(userId, userData) {
    const { data } = await api.patch(`/admin/users/${userId}/`, userData);
    return data;
}

export async function deactivateAdminUser(userId) {
    await api.delete(`/admin/users/${userId}/`);
}

export async function getAdminLocations(signal) {
    const { data } = await api.get("/admin/maps/", { signal });
    return data;
}

export async function createAdminLocation(locationData) {
    const { data } = await api.post("/admin/maps/", locationData);
    return data;
}

export async function updateAdminLocation(locationId, locationData) {
    const { data } = await api.patch(`/admin/maps/${locationId}/`, locationData);
    return data;
}

export async function deactivateAdminLocation(locationId) {
    await api.delete(`/admin/maps/${locationId}/`);
}

export async function uploadAdminLocationImage(locationId, file) {
    const formData = new FormData();
    formData.append("image", file);
    const { data } = await api.post(
        `/admin/maps/${locationId}/images/`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } },
    );
    return data;
}

export async function updateAdminLocationImage(locationId, imageId, imageData) {
    const payload = new FormData();
    if (imageData.image) payload.append("image", imageData.image);
    if (typeof imageData.is_active === "boolean") {
        payload.append("is_active", String(imageData.is_active));
    }

    const { data } = await api.patch(
        `/admin/maps/${locationId}/images/${imageId}/`,
        payload,
        { headers: { "Content-Type": "multipart/form-data" } },
    );
    return data;
}

export async function deactivateAdminLocationImage(locationId, imageId) {
    await api.delete(`/admin/maps/${locationId}/images/${imageId}/`);
}
