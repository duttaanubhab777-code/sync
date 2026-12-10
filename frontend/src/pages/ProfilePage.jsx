import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import {
    Camera,
    Trash2,
    Save,
    Ban,
    CheckCircle2,
    Loader2,
    Mail,
    Phone,
    AtSign,
    ShieldCheck,
    Crown,
    Power,
    Download,
    Building2,
    BadgeCheck,
    Clock,
    ArrowRight
} from "lucide-react";
import Avatar from "../components/Avatar.jsx";
import VerifiedBadge from "../components/VerifiedBadge.jsx";
import SyncLogo from "../components/SyncLogo.jsx";
import ChangePasswordCard from "../components/ChangePasswordCard.jsx";
import SavedMediaCard from "../components/SavedMediaCard.jsx";
import EnableNotifications from "../components/notifications/EnableNotifications.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import useSignOut from "../hooks/useSignOut.js";
import {
    fetchBlockedUsers,
    unblockUserById,
    updateMyProfile
} from "../store/authSlice.js";
import { uploadMediaToCloudinary } from "../services/media.js";
import { isPlatformAdmin, isApprovedBusiness } from "../App.jsx";
import { useAppUpdates, isAndroidApp } from "../services/appUpdate.js";

export default function ProfilePage() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const signOut = useSignOut();
    const { hasUpdate } = useAppUpdates({ autoLoad: isAndroidApp });
    const { user, blockedUsers } = useSelector(state => state.auth);

    const [fullName, setFullName] = useState(user?.fullName || "");
    const [about, setAbout] = useState(
        user?.about || "Hello ! I am using Sync 😃"
    );
    const [saving, setSaving] = useState(false);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const [confirmLogout, setConfirmLogout] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [message, setMessage] = useState("");
    // If the photo failed to upload during register, prompt the user here to upload it again
    const [error, setError] = useState(
        location.state?.avatarUploadFailed
            ? "Your account is ready, but the profile photo could not be uploaded. Please choose it again."
            : ""
    );

    const isAdmin = isPlatformAdmin(user);
    const isSuperAdmin = Boolean(
        user?.isSuperAdmin || user?.role === "superAdmin"
    );
    const isBusiness = isApprovedBusiness(user);
    const bizStatus = user?.businessStatus || "none";
    const mustKeepLogo =
        user?.accountType === "business" &&
        (bizStatus === "pending" || bizStatus === "approved");

    useEffect(() => {
        if (user) {
            setFullName(user.fullName || "");
            setAbout(user.about || "");
        }
    }, [user]);

    useEffect(() => {
        dispatch(fetchBlockedUsers());
    }, [dispatch]);

    const handleConfirmLogout = async () => {
        if (loggingOut) return;
        setLoggingOut(true);
        await signOut();
    };

    const handleSaveProfile = async e => {
        e.preventDefault();
        setSaving(true);
        setMessage("");
        setError("");
        try {
            await dispatch(
                updateMyProfile({
                    fullName: fullName.trim(),
                    about: about.trim()
                })
            ).unwrap();
            setMessage("Profile updated successfully");
        } catch (err) {
            setError(typeof err === "string" ? err : "Failed to update profile");
        } finally {
            setSaving(false);
        }
    };

    const handleAvatarUpload = async e => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploadingAvatar(true);
        setMessage("");
        setError("");
        try {
            const media = await uploadMediaToCloudinary(file, undefined, {
                purpose: "avatar"
            });
            await dispatch(updateMyProfile({ avatar: media.url })).unwrap();
            setMessage("Profile photo updated");
        } catch (err) {
            setError(err.message || "Avatar upload failed");
        } finally {
            setUploadingAvatar(false);
        }
    };

    const handleRemoveAvatar = async () => {
        setUploadingAvatar(true);
        setMessage("");
        setError("");
        try {
            await dispatch(updateMyProfile({ avatar: "" })).unwrap();
            setMessage("Profile photo removed");
        } catch (err) {
            setError(typeof err === "string" ? err : "Could not remove photo");
        } finally {
            setUploadingAvatar(false);
        }
    };

    const handleUnblock = async userId => {
        try {
            await dispatch(unblockUserById(userId)).unwrap();
        } catch (err) {
            setError(typeof err === "string" ? err : "Could not unblock user");
        }
    };

    return (
        <div className="sync-profile-page">
            <div className="sync-profile-container">
                <div className="sync-profile-card sync-profile-main">
                    <div className={`sync-profile-cover${isBusiness ? " is-business" : ""}`}>
                        <SyncLogo size="cover" />
                    </div>
                    <div className="sync-profile-body">
                        <div className="sync-profile-avatar-row">
                            <Avatar
                                src={user?.avatar}
                                name={user?.fullName || user?.username}
                                size={88}
                            />
                            <div className="sync-profile-avatar-actions">
                                <label className="sync-btn primary sm">
                                    {uploadingAvatar ? (
                                        <Loader2 size={15} className="spin" />
                                    ) : (
                                        <Camera size={15} />
                                    )}
                                    <span>
                                        {uploadingAvatar
                                            ? "Uploading..."
                                            : "Upload Photo"}
                                    </span>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        hidden
                                        onChange={handleAvatarUpload}
                                        disabled={uploadingAvatar}
                                    />
                                </label>
                                {user?.avatar && !mustKeepLogo && (
                                    <button
                                        type="button"
                                        className="sync-btn ghost sm"
                                        onClick={handleRemoveAvatar}
                                        disabled={uploadingAvatar}
                                    >
                                        <Trash2 size={15} />
                                        <span>Remove</span>
                                    </button>
                                )}
                                <button
                                    type="button"
                                    className="sync-btn secondary sm"
                                    onClick={() => navigate("/updates")}
                                >
                                    <Download size={15} />
                                    <span>
                                        {hasUpdate ? "Update available" : "App updates"}
                                    </span>
                                </button>
                                {isAdmin && (
                                    <button
                                        type="button"
                                        className="sync-btn secondary sm"
                                        onClick={() => navigate("/admin")}
                                    >
                                        {isSuperAdmin ? (
                                            <Crown size={15} />
                                        ) : (
                                            <ShieldCheck size={15} />
                                        )}
                                        <span>
                                            {isSuperAdmin
                                                ? "Super Admin Panel"
                                                : "Admin Dashboard"}
                                        </span>
                                    </button>
                                )}
                            </div>
                        </div>

                        {message && (
                            <div className="sync-alert success">
                                <CheckCircle2 size={16} /> {message}
                            </div>
                        )}
                        {error && <div className="sync-alert error">{error}</div>}

                        <div className="sync-profile-identity">
                            <h2>{isBusiness ? "Business Profile" : "My Profile"}</h2>
                            {isBusiness && user?.businessName && (
                                <div className="sync-profile-bizline">
                                    <Building2 size={16} />
                                    <strong>{user.businessName}</strong>
                                    <VerifiedBadge variant="business" size={18} />
                                </div>
                            )}
                            <p className="sync-muted">
                                {isBusiness
                                    ? "Manage your verified Sync Business profile, logo, notifications, and blocked contacts"
                                    : "Manage your Sync profile information, push notifications, avatar, and blocked contacts"}
                            </p>
                        </div>

                        <form
                            className="sync-profile-form"
                            onSubmit={handleSaveProfile}
                        >
                            <div className="sync-field">
                                <label>Full Name</label>
                                <input
                                    type="text"
                                    minLength={3}
                                    maxLength={50}
                                    value={fullName}
                                    onChange={e => setFullName(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="sync-field">
                                <label>About (Bio)</label>
                                <textarea
                                    rows={2}
                                    maxLength={140}
                                    value={about}
                                    onChange={e => setAbout(e.target.value)}
                                />
                            </div>

                            <div className="sync-readonly-grid">
                                <div className="sync-readonly-item">
                                    <AtSign size={15} />
                                    <div>
                                        <span>Username</span>
                                        <strong>@{user?.username}</strong>
                                    </div>
                                </div>
                                <div className="sync-readonly-item">
                                    <Mail size={15} />
                                    <div>
                                        <span>Email</span>
                                        <strong>{user?.email}</strong>
                                    </div>
                                </div>
                                <div className="sync-readonly-item">
                                    <Phone size={15} />
                                    <div>
                                        <span>Phone</span>
                                        <strong>{user?.phoneNumber || "Not added"}</strong>
                                    </div>
                                </div>
                                <div className="sync-readonly-item">
                                    {isSuperAdmin ? (
                                        <Crown size={15} />
                                    ) : (
                                        <ShieldCheck size={15} />
                                    )}
                                    <div>
                                        <span>Platform Role</span>
                                        <strong>
                                            {isSuperAdmin
                                                ? "Super Admin (.env)"
                                                : user?.role === "admin"
                                                  ? "Platform Admin"
                                                  : "User"}
                                        </strong>
                                    </div>
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="sync-btn primary"
                                disabled={saving}
                            >
                                <Save size={16} />
                                <span>
                                    {saving
                                        ? "Saving..."
                                        : "Save Profile Changes"}
                                </span>
                            </button>
                        </form>
                    </div>
                </div>

                <div
                    className={`sync-profile-card sync-profile-biz${
                        isBusiness ? " is-business" : ""
                    }`}
                >
                    <span className="sync-profile-biz-icon">
                        {isBusiness ? (
                            <BadgeCheck size={22} />
                        ) : bizStatus === "pending" ? (
                            <Clock size={22} />
                        ) : (
                            <Building2 size={22} />
                        )}
                    </span>
                    <div className="sync-profile-biz-text">
                        <h3>
                            {isBusiness
                                ? user?.businessName || "Approved Business"
                                : bizStatus === "pending"
                                  ? "Business request in review"
                                  : bizStatus === "suspended"
                                    ? "Business account paused"
                                    : bizStatus === "rejected"
                                      ? "Business request not approved"
                                      : "Switch to a Business account"}
                        </h3>
                        <p className="sync-muted">
                            {isBusiness
                                ? "Your gold Business badge and workspace are active."
                                : bizStatus === "pending"
                                  ? "An admin is reviewing your Business request. Tap to check status."
                                  : bizStatus === "suspended"
                                    ? "Business features are paused by an admin. Tap to see details."
                                    : bizStatus === "rejected"
                                      ? "Review the admin's note and submit a fresh request."
                                      : "Upgrade your account to represent your brand on Sync."}
                        </p>
                    </div>
                    <button
                        type="button"
                        className={`sync-btn ${isBusiness ? "biz-gold" : "secondary"} sm`}
                        onClick={() => navigate("/business")}
                    >
                        <span>
                            {isBusiness
                                ? "Business Hub"
                                : bizStatus === "pending"
                                  ? "View status"
                                  : bizStatus === "suspended"
                                    ? "Details"
                                    : bizStatus === "rejected"
                                      ? "Reapply"
                                      : "Upgrade"}
                        </span>
                        <ArrowRight size={15} />
                    </button>
                </div>

                <ChangePasswordCard email={user?.email || ""} />

                <SavedMediaCard />

                <div className="sync-profile-card sync-signout-card">
                    <div>
                        <h3>Push Notifications & Device Session</h3>
                        <p className="sync-muted">
                            Enable push notifications for instant chat messages
                            and Admin notices, or sign out of this device.
                        </p>
                    </div>
                    <div className="sync-profile-avatar-actions">
                        <EnableNotifications />
                        <button
                            type="button"
                            className="sync-btn danger sm"
                            onClick={() => setConfirmLogout(true)}
                        >
                            <Power size={15} />
                            <span>Sign Out</span>
                        </button>
                    </div>
                </div>

                {confirmLogout && (
                    <ConfirmDialog
                        icon={Power}
                        title="Sign out of Sync?"
                        message="You will need to sign in again to read your chats and stories."
                        confirmLabel="Sign out"
                        busy={loggingOut}
                        onConfirm={handleConfirmLogout}
                        onCancel={() => setConfirmLogout(false)}
                    />
                )}

                <div className="sync-profile-card">
                    <h3>
                        <Ban size={18} /> Blocked Users ({blockedUsers.length})
                    </h3>
                    <p className="sync-muted">
                        Blocked users cannot start direct chats or send you
                        direct messages.
                    </p>

                    {blockedUsers.length === 0 ? (
                        <div className="sync-empty-hint">
                            You have not blocked any users.
                        </div>
                    ) : (
                        <div className="sync-blocked-list">
                            {blockedUsers.map(b => (
                                <div key={b._id} className="sync-user-row">
                                    <Avatar
                                        src={b.avatar}
                                        name={b.fullName || b.username}
                                        size={40}
                                    />
                                    <div className="sync-user-meta">
                                        <div className="sync-user-name">
                                            {b.fullName}
                                        </div>
                                        <div className="sync-user-sub">
                                            @{b.username}
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        className="sync-btn secondary sm"
                                        onClick={() => handleUnblock(b._id)}
                                    >
                                        Unblock
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
