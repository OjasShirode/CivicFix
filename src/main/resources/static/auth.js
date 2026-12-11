// Shared authentication helpers for CivicFix (Firebase Auth + Realtime Database)
(function () {
    const { auth, db } = window.cfFirebase;
    const isStatic = location.protocol === "file:" || location.pathname.endsWith(".html");

    const ROUTES = isStatic
        ? {
            home: "index.html",
            citizen: "citizen-dashboard.html",
            admin: "admin-dashboard.html",
            report: "report-issue.html",
            login: "login.html",
            register: "register.html"
        }
        : {
            home: "/",
            citizen: "/citizen/dashboard",
            admin: "/admin/dashboard",
            report: "/citizen/report",
            login: "/login",
            register: "/register"
        };

    /** Turn Firebase error codes into readable messages. */
    function friendlyError(err) {
        const map = {
            "auth/email-already-in-use": "This email is already registered. Try logging in.",
            "auth/invalid-email": "Please enter a valid email address.",
            "auth/weak-password": "Password must be at least 6 characters.",
            "auth/invalid-credential": "Incorrect email or password.",
            "auth/wrong-password": "Incorrect email or password.",
            "auth/user-not-found": "No account found with this email.",
            "auth/operation-not-allowed": "Email/Password sign-in is disabled in Firebase Authentication.",
            "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
            "auth/network-request-failed": "Network error. Check your internet connection.",
            "auth/requires-recent-login": "Please log in again before changing your password.",
            "PERMISSION_DENIED": "Permission denied by database rules."
        };
        if (err && map[err.code]) return map[err.code];
        if (err && /permission_denied/i.test(err.message || "")) return map["PERMISSION_DENIED"];
        return (err && err.message) || "Something went wrong. Please try again.";
    }

    /** Read a user's profile from Realtime DB: users/{uid} */
    async function getProfile(uid) {
        const snap = await db.ref("users/" + uid).get();
        return snap.exists() ? snap.val() : null;
    }

    /** Citizen or Admin registration: create the Auth user, then store details in Realtime DB. */
    async function registerUser({ name, email, phone, area, password, role = "citizen", department = "" }) {
        const cleanEmail = email.trim();
        const safeRole = role === "admin" ? "admin" : "citizen";
        const cred = await auth.createUserWithEmailAndPassword(cleanEmail, password);
        const user = cred.user;
        const record = {
            uid: user.uid,
            name,
            email: user.email || cleanEmail.toLowerCase(),
            phone,
            area,
            role: safeRole,
            createdAt: Date.now()
        };
        if (safeRole === "admin" && department) {
            record.department = department;
        }
        try {
            await user.updateProfile({ displayName: name });
            await db.ref("users/" + user.uid).set(record);
        } catch (e) {
            // Don't leave an Auth account without a profile record
            await user.delete().catch(() => {});
            throw e;
        }
        return { user, profile: record };
    }

    /** Backward-compatible wrapper for citizen registration. */
    function registerCitizen(data) {
        return registerUser({ ...data, role: "citizen" });
    }

    /**
     * Login. expectedRole is "citizen" or "admin": the role stored in the database
     * must match the login tab, otherwise the user is signed out again.
     */
    async function login(email, password, expectedRole) {
        const cred = await auth.signInWithEmailAndPassword(email.trim(), password);
        const profile = await getProfile(cred.user.uid);
        if (!profile) {
            await auth.signOut();
            throw new Error("No profile found for this account. Please register first.");
        }
        if (profile.role !== expectedRole) {
            await auth.signOut();
            throw new Error(expectedRole === "admin"
                ? "This account does not have administrator access."
                : "Administrators must use the Admin login tab.");
        }
        return profile;
    }

    async function logout() {
        await auth.signOut();
        window.location.href = ROUTES.login;
    }

    function resetPassword(email) {
        return auth.sendPasswordResetEmail(email.trim());
    }

    async function changePassword(currentPassword, newPassword) {
        const user = auth.currentUser;
        const cred = firebase.auth.EmailAuthProvider.credential(user.email, currentPassword);
        await user.reauthenticateWithCredential(cred);
        await user.updatePassword(newPassword);
    }

    async function updateOwnProfile(uid, { name, phone, area }) {
        await db.ref("users/" + uid).update({ name, phone, area });
        if (auth.currentUser) await auth.currentUser.updateProfile({ displayName: name });
    }

    /**
     * Route guard for protected pages. Calls onReady(user, profile) when the
     * signed-in user has the required role; otherwise redirects to login.
     */
    function requireRole(role, onReady) {
        auth.onAuthStateChanged(async (user) => {
            if (!user) { window.location.replace(ROUTES.login); return; }
            try {
                const profile = await getProfile(user.uid);
                if (!profile || profile.role !== role) {
                    await auth.signOut();
                    window.location.replace(ROUTES.login);
                    return;
                }
                onReady(user, profile);
            } catch (e) {
                console.error(e);
                window.location.replace(ROUTES.login);
            }
        });
    }

    /** If someone is already signed in with the same role (or no specific role requested), send them to their dashboard. */
    function redirectIfSignedIn(getTargetRole) {
        auth.onAuthStateChanged(async (user) => {
            if (!user) return;
            const profile = await getProfile(user.uid).catch(() => null);
            if (!profile) return;
            const targetRole = typeof getTargetRole === "function" ? getTargetRole() : getTargetRole;
            if (!targetRole || profile.role === targetRole) {
                window.location.replace(ROUTES[profile.role] || ROUTES.login);
            }
        });
    }

    window.CivicFixAuth = {
        ROUTES,
        friendlyError,
        getProfile,
        registerUser,
        registerCitizen,
        login,
        logout,
        resetPassword,
        changePassword,
        updateOwnProfile,
        requireRole,
        redirectIfSignedIn
    };
})();
