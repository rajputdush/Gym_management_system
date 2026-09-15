import client from "./client";

// ---- Auth ----
export const login = (email, password) =>
  client.post("/auth/login", { email, password }).then((r) => r.data);

export const registerAdmin = (payload) =>
  client.post("/register-admin", payload).then((r) => r.data);

export const deleteUser = (userId) =>
  client.delete(`/admin/delete-user/${userId}`).then((r) => r.data);

export const getMemberInfo = (userId) =>
  client.get(`/admin/memberInfo/${userId}`).then((r) => r.data);

export const getTrainerInfo = (userId) =>
  client.get(`/admin/trainerInfo/${userId}`).then((r) => r.data);

export const getMyProfile = () =>
  client.get(`/me`).then((r) => r.data);

// ---- Members ----
export const getAllMembers = () =>
  client.get("/admin/members").then((r) => r.data);

export const createMember = (payload) =>
  client.post("/admin/create-member", payload).then((r) => r.data);

export const updateMember = (id, payload) =>
  client.patch(`/admin/memberUpdate/${id}`, payload).then((r) => r.data);

// ---- Trainers ----
export const getAllTrainers = () =>
  client.get("/admin/trainers").then((r) => r.data);

export const createTrainer = (payload) =>
  client.post("/admin/create-trainer", payload).then((r) => r.data);

export const updateTrainer = (id, payload) =>
  client.patch(`/admin/trainerUpdate/${id}`, payload).then((r) => r.data);

export const payTrainerSalary = (trainerId, payload) =>
  client.post(`/admin/pay-trainer-salary/${trainerId}`, payload).then((r) => r.data);

// ---- Plans ----
export const getAllPlans = () =>
  client.get("/plans").then((r) => r.data);

export const createPlan = (payload) =>
  client.post("/admin/create-plan", payload).then((r) => r.data);

export const updatePlan = (id, payload) =>
  client.patch(`/admin/update-plan/${id}`, payload).then((r) => r.data);

export const deletePlan = (id) =>
  client.delete(`/admin/delete-plan/${id}`).then((r) => r.data);

export const applyBulkDiscount = (payload) =>
  client.patch("/admin/bulk-discount", payload).then((r) => r.data);

// ---- Payments ----
export const getAllPayments = () =>
  client.get("/admin/payments").then((r) => r.data);

export const createPayment = (memberId, method) =>
  client.post(`/admin/member-payment/${memberId}`, { method }).then((r) => r.data);

export const renewMyMembership = (method = "online", planId = null) =>
  client.post("/member/renew-membership", { method, planId }).then((r) => r.data);

export const getDiscountAnalytics = () =>
  client.get("/api/payments/discount-analytics").then((r) => r.data);

export const getNotifications = () =>
  client.get("/api/notifications").then((r) => r.data);

export const markNotificationsRead = () =>
  client.patch("/api/notifications/read-all").then((r) => r.data);

export const invoiceUrl = (paymentId) =>
  `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/invoice/${paymentId}`;

// ---- Attendance ----
export const getAllAttendance = () =>
  client.get("/admin/attendance").then((r) => r.data);

export const markAttendance = (payload) =>
  client.post("/admin/member/attendence", payload).then((r) => r.data);

export const updateAttendance = (id, status) =>
  client.patch(`/admin/member/attendence-update/${id}`, { status }).then((r) => r.data);

// ---- Expenses ----
export const getAllExpenses = () =>
  client.get("/admin/expenses").then((r) => r.data);

export const createExpense = (payload) =>
  client.post("/admin/create-expense", payload).then((r) => r.data);

export const deleteExpense = (id) =>
  client.delete(`/admin/delete-expense/${id}`).then((r) => r.data);

// ---- Group Classes ----
export const getAllClasses = () =>
  client.get("/admin/classes").then((r) => r.data);

export const createClass = (payload) =>
  client.post("/admin/create-class", payload).then((r) => r.data);

export const bookClassMember = (classId, memberId) =>
  client.post(`/admin/book-class/${classId}`, { memberId }).then((r) => r.data);

export const cancelClass = (classId) =>
  client.patch(`/admin/cancel-class/${classId}`).then((r) => r.data);

export const updateClass = (classId, payload) =>
  client.patch(`/admin/update-class/${classId}`, payload).then((r) => r.data);

export const deleteClass = (classId) =>
  client.delete(`/admin/delete-class/${classId}`).then((r) => r.data);


// ---- Inventory & POS ----
export const getAllInventory = () =>
  client.get("/admin/inventory").then((r) => r.data);

export const createInventory = (payload) =>
  client.post("/admin/create-inventory", payload).then((r) => r.data);

export const sellInventory = (id, quantity) =>
  client.post(`/admin/sell-inventory/${id}`, { quantity }).then((r) => r.data);

// ---- Operations & Retention ----
export const getEquipmentLogs = () =>
  client.get("/admin/equipment-logs").then((r) => r.data);

export const createEquipmentLog = (payload) =>
  client.post("/admin/create-equipment-log", payload).then((r) => r.data);

export const updateEquipmentLog = (id, payload) =>
  client.patch(`/admin/update-equipment-log/${id}`, payload).then((r) => r.data);

export const getFeedbacks = () =>
  client.get("/admin/feedback").then((r) => r.data);

export const createFeedback = (payload) =>
  client.post("/admin/create-feedback", payload).then((r) => r.data);

export const addFeedbackNote = (id, payload) =>
  client.patch(`/admin/feedback/${id}/note`, payload).then((r) => r.data);

export const getAtRiskMembers = () =>
  client.get("/admin/at-risk-members").then((r) => r.data);


