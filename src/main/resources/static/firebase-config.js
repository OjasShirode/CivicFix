// Firebase initialisation shared by every page (compat SDK so it works over file://, Live Server, and Spring Boot).
(function () {
    const firebaseConfig = {
        apiKey: "AIzaSyAA_l0gnImpARjMToFLav0ZRaUa1kYN2Po",
        authDomain: "civicfix-734a6.firebaseapp.com",
        databaseURL: "https://civicfix-734a6-default-rtdb.firebaseio.com",
        projectId: "civicfix-734a6",
        storageBucket: "civicfix-734a6.firebasestorage.app",
        messagingSenderId: "14887914871",
        appId: "1:14887914871:web:457e1c4b915cce2a2fe572",
        measurementId: "G-245NV6203E"
    };

    const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(firebaseConfig);
    const auth = firebase.auth();
    const db = firebase.database();

    window.cfFirebase = { app, auth, db, analytics: null };

    if (firebase.analytics && (location.protocol === "http:" || location.protocol === "https:")) {
        firebase.analytics.isSupported().then((supported) => {
            if (supported) window.cfFirebase.analytics = firebase.analytics();
        }).catch(() => {});
    }
})();
