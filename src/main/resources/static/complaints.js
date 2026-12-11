// Shared complaint management helpers for CivicFix (Firebase Realtime Database)
(function () {
    const { db } = window.cfFirebase;

    const CATEGORIES = [
        "Road Damage / Potholes",
        "Garbage Collection",
        "Water Leakage",
        "Streetlight Problems",
        "Drainage Problems",
        "Other Issues"
    ];

    const DEPARTMENTS = [
        "Unassigned",
        "Road Maintenance Department",
        "Sanitation Department",
        "Water Supply Department",
        "Electrical Department",
        "Drainage & Sewerage Department",
        "General Administration"
    ];

    const STATUSES = ["Submitted", "Under Review", "In Progress", "Resolved"];

    /** Resize and compress an image File to a lightweight JPEG data URL for Realtime DB storage. */
    function compressImage(file, maxSize = 800, quality = 0.72) {
        return new Promise((resolve, reject) => {
            if (!file) { resolve(""); return; }
            if (!file.type.startsWith("image/")) {
                reject(new Error("Please choose a valid image file (JPG, PNG, or WebP)."));
                return;
            }
            const reader = new FileReader();
            reader.onerror = () => reject(new Error("Could not read the selected image."));
            reader.onload = () => {
                const img = new Image();
                img.onerror = () => reject(new Error("Invalid image file."));
                img.onload = () => {
                    let { width, height } = img;
                    if (width > maxSize || height > maxSize) {
                        if (width >= height) {
                            height = Math.round((height * maxSize) / width);
                            width = maxSize;
                        } else {
                            width = Math.round((width * maxSize) / height);
                            height = maxSize;
                        }
                    }
                    const canvas = document.createElement("canvas");
                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext("2d");
                    ctx.drawImage(img, 0, 0, width, height);
                    resolve(canvas.toDataURL("image/jpeg", quality));
                };
                img.src = reader.result;
            };
            reader.readAsDataURL(file);
        });
    }

    /** Atomically generate a sequential human-readable complaint ID like CF-1001. */
    async function generateComplaintId() {
        const res = await db.ref("counters/complaintSeq").transaction((curr) => (curr || 1000) + 1);
        return "CF-" + res.snapshot.val();
    }

    /** Create a new complaint record and public tracking summary. */
    async function submitComplaint({ user, profile, title, category, description, location, imageData }) {
        const complaintId = await generateComplaintId();
        const now = Date.now();
        const pushRef = db.ref("complaints").push();
        const history = [{
            status: "Submitted",
            note: "Complaint submitted by citizen.",
            by: profile.name,
            at: now
        }];

        const record = {
            id: pushRef.key,
            complaintId,
            title: title.trim(),
            category,
            description: description.trim(),
            location: location.trim(),
            imageData: imageData || "",
            status: "Submitted",
            department: "Unassigned",
            adminRemarks: "",
            userId: user.uid,
            citizenName: profile.name,
            citizenPhone: profile.phone || "",
            createdAt: now,
            updatedAt: now,
            history
        };

        const trackingSummary = {
            complaintId,
            title: record.title,
            category: record.category,
            location: record.location,
            status: record.status,
            department: record.department,
            adminRemarks: "",
            createdAt: now,
            updatedAt: now,
            history
        };

        await Promise.all([
            pushRef.set(record),
            db.ref("tracking/" + complaintId).set(trackingSummary)
        ]);
        return record;
    }

    /** Subscribe to all complaints submitted by a given citizen UID. */
    function subscribeMyComplaints(uid, onData, onError) {
        const query = db.ref("complaints").orderByChild("userId").equalTo(uid);
        const handler = (snap) => {
            const items = Object.entries(snap.val() || {})
                .map(([key, val]) => ({ ...val, id: val.id || key }))
                .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
            onData(items);
        };
        query.on("value", handler, onError);
        return () => query.off("value", handler);
    }

    /** Subscribe to all complaints (Admin only per database rules). */
    function subscribeAllComplaints(onData, onError) {
        const ref = db.ref("complaints");
        const handler = (snap) => {
            const items = Object.entries(snap.val() || {})
                .map(([key, val]) => ({ ...val, id: val.id || key }))
                .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
            onData(items);
        };
        ref.on("value", handler, onError);
        return () => ref.off("value", handler);
    }

    /** Update complaint status, assigned department, remarks, and append history. */
    async function updateComplaint(pushKey, complaintId, { status, department, adminRemarks, adminName }) {
        const now = Date.now();
        const compSnap = await db.ref("complaints/" + pushKey).get();
        if (!compSnap.exists()) throw new Error("Complaint record not found.");
        const existing = compSnap.val();
        const history = Array.isArray(existing.history) ? existing.history.slice() : [];

        const parts = [];
        if (department && department !== existing.department) {
            parts.push("Assigned to " + department);
        }
        if (adminRemarks && adminRemarks.trim() !== (existing.adminRemarks || "")) {
            parts.push("Remarks: " + adminRemarks.trim());
        }
        history.push({
            status,
            note: parts.length ? parts.join(" · ") : "Status updated to " + status,
            by: adminName || "Administrator",
            at: now
        });

        const updates = {
            status,
            department: department || "Unassigned",
            adminRemarks: (adminRemarks || "").trim(),
            updatedAt: now,
            history
        };

        await Promise.all([
            db.ref("complaints/" + pushKey).update(updates),
            db.ref("tracking/" + complaintId).update({
                complaintId,
                title: existing.title,
                category: existing.category,
                location: existing.location,
                createdAt: existing.createdAt,
                ...updates
            })
        ]);
    }

    /** Fetch public tracking summary by complaint ID (e.g. CF-1001). */
    async function getTrackingById(complaintId) {
        const cleanId = complaintId.trim().toUpperCase();
        const snap = await db.ref("tracking/" + cleanId).get();
        return snap.exists() ? snap.val() : null;
    }

    /** Format status text as a Bootstrap badge class suffix. */
    function statusBadgeClass(status) {
        switch (status) {
            case "Resolved": return "bg-success";
            case "In Progress": return "bg-warning text-dark";
            case "Under Review": return "bg-info text-dark";
            default: return "bg-primary";
        }
    }

    /** Compute summary counts across a list of complaints. */
    function summarize(items) {
        const counts = { total: items.length, pending: 0, inProgress: 0, resolved: 0 };
        items.forEach((c) => {
            if (c.status === "Resolved") counts.resolved++;
            else if (c.status === "In Progress") counts.inProgress++;
            else counts.pending++;
        });
        return counts;
    }

    window.CivicFixComplaints = {
        CATEGORIES,
        DEPARTMENTS,
        STATUSES,
        compressImage,
        submitComplaint,
        subscribeMyComplaints,
        subscribeAllComplaints,
        updateComplaint,
        getTrackingById,
        statusBadgeClass,
        summarize
    };
})();
