export const CURRENT_USER_QUERY_KEY = ["auth", "current-user"];

export const adminQueryKeys = {
    all: ["admin"],
    access: (username) => [...adminQueryKeys.all, "access", username],
    permissions: () => [...adminQueryKeys.all, "permissions"],
    users: (params) =>
        params
            ? [...adminQueryKeys.all, "users", params]
            : [...adminQueryKeys.all, "users"],
    locations: () => [...adminQueryKeys.all, "locations"],
};

export const socialQueryKeys = {
    friends: (username) => ["social", "friends", username],
    friendRequests: (username) => ["social", "friend-requests", username],
    roomInvitations: (username) => ["social", "room-invitations", username],
};
