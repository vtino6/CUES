import axios from "axios";

const baseURL = window.location.hostname.includes("onrender.com")
  ? "https://rehearsalmanager.onrender.com"
  : "http://localhost:8081";

const api = axios.create({ 
  baseURL,
  timeout: 10000 // 10 second timeout to prevent hanging
});

// ---- Rehearsals ----
export const getRehearsals = () => api.get("/rehearsals/all");
export const addRehearsal = (rehearsal) => api.post("/rehearsals/add", rehearsal);
export const updateRehearsal = (id, rehearsal) => api.put(`/rehearsals/update/${id}`, rehearsal);
export const deleteRehearsal = (id) => api.delete(`/rehearsals/delete/${id}`);

// ---- Scripts ----
export const uploadScript = (file, playId) => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("playId", playId);
  return api.post("/scripts/upload", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};

export const parseScript = (scriptId) => api.post(`/scripts/${scriptId}/parse`);
export const rematchScriptCharacters = (scriptId) => api.post(`/scripts/${scriptId}/rematch`);
export const syncCharacterScenesForPlay = (playId) => api.post(`/scripts/play/${playId}/sync-character-scenes`);
export const getScriptsByPlay = (playId) => api.get(`/scripts/play/${playId}`);
export const getScript = (id) => api.get(`/scripts/${id}`);
export const getScriptLines = (id, scene = null) => {
  const params = scene ? { params: { scene } } : {};
  return api.get(`/scripts/${id}/lines`, params);
};
export const getScriptScenes = (id) => api.get(`/scripts/${id}/scenes`);
export const deleteScript = (id) => api.delete(`/scripts/${id}`);

// ---- Assignments ----
export const getAssignments = () => api.get("/assignments/all");
export const addAssignment = (assignment) => api.post("/assignments/add", assignment);
export const updateAssignment = (id, assignment) => api.put(`/assignments/update/${id}`, assignment);
export const deleteAssignment = (id) => api.delete(`/assignments/delete/${id}`);

// ---- Actors (now users with ACTOR role) ----
export const getActors = () => api.get("/users/actors");
export const getActorById = (id) => api.get(`/users/actors/${id}`);
// To add an actor, use addUser and then assign ACTOR role via assignRolesToUser
export const addActor = (user) => api.post("/users/add", user);
export const updateActor = (id, user) => api.put(`/users/update/${id}`, user);
export const deleteActor = (id) => api.delete(`/users/delete/${id}`);

// ---- Plays ----
export const getPlays = () => api.get("/plays/all");
export const addPlay = (play) => api.post("/plays/add", play);
export const updatePlay = (id, play) => api.put(`/plays/update/${id}`, play);
export const deletePlay = (id) => api.delete(`/plays/delete/${id}`);

// ---- Characters ----
export const getCharacters = () => api.get("/characters/all");
export const addCharacter = (character) => api.post("/characters/add", character);
export const updateCharacter = (id, character) => api.put(`/characters/update/${id}`, character);
export const deleteCharacter = (id) => api.delete(`/characters/delete/${id}`);

// ---- Character Scenes ----
export const getCharactersForScene = (playId, sceneKey) =>
  api.get(`/character-scenes/play/${playId}/scene`, { params: { sceneKey } });
export const getAllCharacterScenesForPlay = (playId) =>
  api.get(`/character-scenes/play/${playId}/all`);
export const assignCharacterToScene = (characterId, playId, sceneKey, sceneLabel) =>
  api.post("/character-scenes/assign", { characterId, playId, sceneKey, sceneLabel });
export const removeCharacterFromScene = (characterId, playId, sceneKey) =>
  api.delete("/character-scenes/remove", { params: { characterId, playId, sceneKey } });
export const autoMatchAllCharacters = (playId) =>
  api.post(`/character-scenes/play/${playId}/auto-match`);

// ---- Rehearsal Participations ----
export const getParticipations = () => api.get("/participations/all");
export const addParticipation = (participation) => api.post("/participations/add", participation);
export const updateParticipation = (id, participation) => api.put(`/participations/update/${id}`, participation);
export const deleteParticipation = (id) => api.delete(`/participations/delete/${id}`);

// ---- Productions ----
export const createProduction = (productionData) => api.post("/productions/create", productionData);
export const joinProduction = (code) => api.post("/productions/join", { code });
export const getAllProductions = () => api.get("/productions/all");
export const getMyProductions = () => api.get("/productions/my-productions");
export const getProductionById = (id) => api.get(`/productions/${id}`);
export const getProductionParticipants = (id) => api.get(`/productions/${id}/participants`);
export const getMyParticipations = () => api.get("/productions/my-participations");
export const selectScriptForProduction = (productionId, scriptId) => api.put(`/productions/${productionId}/select-script/${scriptId}`);
export const assignProductionRoles = (productionId, userId, roles) => api.put(`/productions/${productionId}/participants/${userId}/roles`, roles);
export const deactivateProduction = (id) => api.post(`/productions/${id}/deactivate`);
export const deleteProduction = (id) => api.delete(`/productions/${id}`);

// ---- Stage Layouts ----
export const getStageLayoutsForProduction = (productionId) =>
  api.get(`/stage/production/${productionId}`);

export const getStageLayoutForScene = (productionId, sceneKey) =>
  api.get(`/stage/production/${productionId}`, { params: { sceneKey } });

export const updateStageLayout = (layoutId, payload) =>
  api.put(`/stage/layouts/${layoutId}`, payload);

export const createStagePosition = (layoutId, payload) =>
  api.post(`/stage/layouts/${layoutId}/positions`, payload);

export const updateStagePosition = (positionId, payload) =>
  api.put(`/stage/positions/${positionId}`, payload);

export const deleteStagePosition = (positionId) =>
  api.delete(`/stage/positions/${positionId}`);

// ---- Stage Mappings ----
export const getStageMapping = (productionId, sceneKey) =>
  api.get(`/stage/mappings/production/${productionId}`, { params: { sceneKey } });

export const saveStageMapping = (productionId, sceneKey, payload) =>
  api.put(`/stage/mappings/production/${productionId}`, payload, {
    params: { sceneKey },
  });

// ---- Authentication ----
export const login = (credentials) => api.post("/auth/login", credentials);
export const register = (userData) => api.post("/auth/register", userData);
export const getCurrentUser = () => api.get("/auth/me");

// ---- Users ----
export const getUsers = () => api.get("/users/all");
export const getUserById = (id) => api.get(`/users/${id}`);
export const getUserByUsername = (username) => api.get(`/users/username/${username}`);
export const addUser = (user) => api.post("/users/add", user);
export const updateUser = (id, user) => api.put(`/users/update/${id}`, user);
export const deleteUser = (id) => api.delete(`/users/delete/${id}`);
export const assignRolesToUser = (userId, roleIds) => api.put(`/users/${userId}/roles`, { roleIds });
export const addRoleToUser = (userId, roleId) => api.post(`/users/${userId}/roles/${roleId}`);
export const removeRoleFromUser = (userId, roleId) => api.delete(`/users/${userId}/roles/${roleId}`);
export const getUserRoles = (userId) => api.get(`/users/${userId}/roles`);

// ---- Roles ----
export const getRoles = () => api.get("/roles/all");
export const getRoleById = (id) => api.get(`/roles/${id}`);
export const getRoleByName = (name) => api.get(`/roles/name/${name}`);
export const addRole = (role) => api.post("/roles/add", role);
export const addRoleWithPrivileges = (roleData) => api.post("/roles/add-with-privileges", roleData);
export const updateRole = (id, role) => api.put(`/roles/update/${id}`, role);
export const addPrivilegeToRole = (id, privilege) => api.put(`/roles/${id}/add-privilege`, { privilege });
export const removePrivilegeFromRole = (id, privilege) => api.put(`/roles/${id}/remove-privilege`, { privilege });
export const deleteRole = (id) => api.delete(`/roles/delete/${id}`);

// ---- Cues ----
export const getMyCues = () => api.get("/cues/my-cues");
export const getCuesForProduction = (productionId) => api.get(`/cues/production/${productionId}`);
export const getAllCuesForProduction = (productionId) => api.get(`/cues/production/${productionId}/all`);
export const getCueById = (id) => api.get(`/cues/${id}`);
export const createCue = (productionId, message, targetUserId = null) => 
  api.post("/cues/create", { productionId, message, targetUserId });
export const markCueAsRead = (id) => api.post(`/cues/${id}/read`);
export const getUnreadCueCount = (productionId) => {
  const params = productionId ? { params: { productionId } } : {};
  return api.get("/cues/unread-count", params);
};
export const getCueReadStatus = (id) => api.get(`/cues/${id}/read-status`);

// Add token to requests if available
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle 401 errors (unauthorized)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid, clear it and redirect to login
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default api;

