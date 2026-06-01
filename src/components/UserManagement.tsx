import React, { useState } from "react";
import { User, UserPlus, ShieldAlert, Key, Trash2, Eye, EyeOff, UserCheck, AlertCircle } from "lucide-react";
import { UserAccount } from "../types";

interface UserManagementProps {
  userAccounts: UserAccount[];
  loggedInUsername: string;
  onAddUser: (user: UserAccount) => Promise<any>;
  onDeleteUser: (username: string) => Promise<any>;
}

export default function UserManagement({
  userAccounts,
  loggedInUsername,
  onAddUser,
  onDeleteUser
}: UserManagementProps) {
  // Input fields state
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"admin" | "staff">("staff");

  // UX Feedback indicators
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // State for inline deletion confirmation to avoid window.confirm (which fails in iframes)
  const [confirmDeleteUsername, setConfirmDeleteUsername] = useState<string | null>(null);

  // Toggle password visibility list for specific index passwords
  const [revealPasswordId, setRevealPasswordId] = useState<string | null>(null);

  const toggleRevealPassword = (uname: string) => {
    if (revealPasswordId === uname) {
      setRevealPasswordId(null);
    } else {
      setRevealPasswordId(uname);
    }
  };

  const handleRegisterUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);

    const cleanUsername = username.trim();
    const cleanPassword = password.trim();

    if (!cleanUsername || !cleanPassword) {
      setErrorMsg("Please satisfy both Username and Password fields.");
      return;
    }

    if (cleanUsername.includes(" ")) {
      setErrorMsg("Username cannot contain spaces.");
      return;
    }

    setLoading(true);
    try {
      const res = await onAddUser({
        username: cleanUsername,
        password: cleanPassword,
        role
      });
      setSuccessMsg(res.message || `User '${cleanUsername}' was successfully added.`);
      // Auto reset input fields
      setUsername("");
      setPassword("");
      setRole("staff");
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to add user.");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = async (uname: string) => {
    if (uname.toLowerCase() === loggedInUsername.toLowerCase()) {
      setErrorMsg("You are currently logged in as this user and cannot delete your own active session account!");
      return;
    }

    setSuccessMsg(null);
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await onDeleteUser(uname);
      setSuccessMsg(res.message || `User account '${uname}' deleted successfully.`);
      setConfirmDeleteUsername(null);
    } catch (err: any) {
      setErrorMsg(err.message || `Failed to remove user account '${uname}'.`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6" id="user-management-panel">
      {/* 1. Header description */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-indigo-500" />
            System Roster & User Accounts
          </h2>
          <p className="text-slate-500 text-xs mt-1 leading-relaxed">
            Provision dynamic logins, define authority roles (Admin or Staff), and manage system access credentials securely.
          </p>
        </div>
      </div>

      {/* Success / Error messaging */}
      {successMsg && (
        <div className="p-3 bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-1.5 animate-fadeIn">
          <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 bg-red-100 border border-red-200 text-red-800 text-xs rounded-xl flex items-center gap-1.5 animate-fadeIn">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Container */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs h-fit space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-xs font-bold text-slate-800 tracking-wider uppercase flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-indigo-500" />
              Add System Account
            </h3>
            <p className="text-slate-400 text-[10px] mt-0.5">Create a brand new credential set.</p>
          </div>

          <form onSubmit={handleRegisterUser} className="space-y-4">
            {/* Username Input */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">
                Username Credentials
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="e.g. janesmith"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full text-xs bg-slate-50/50 hover:bg-slate-50 focus:bg-white border border-slate-200 focus:border-indigo-500 rounded-xl px-3.5 py-2.5 outline-hidden transition-all placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">
                Access Password
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="Password string..."
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full text-xs bg-slate-50/50 hover:bg-slate-50 focus:bg-white border border-slate-200 focus:border-indigo-500 rounded-xl px-3.5 py-2.5 outline-hidden transition-all placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* Authority Role selection options */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">
                Authorize Access Level
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRole("staff")}
                  className={`px-3 py-2.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer text-center ${
                    role === "staff"
                      ? "bg-slate-50 border-slate-400 text-slate-900 font-bold shadow-xs"
                      : "bg-white border-slate-200 text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Staff Account
                </button>
                <button
                  type="button"
                  onClick={() => setRole("admin")}
                  className={`px-3 py-2.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer text-center ${
                    role === "admin"
                      ? "bg-indigo-50 border-indigo-400 text-indigo-900 font-bold shadow-xs"
                      : "bg-white border-slate-200 text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Admin Account
                </button>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-100 p-3 rounded-xl text-slate-500 text-[10px] leading-relaxed">
              <div className="font-semibold text-slate-700 flex items-center gap-1 mb-1">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                Access Privileges Summary:
              </div>
              {role === "admin"
                ? "Full administrative system override privileges. Can log Inward Receipts, alter core SKU safety parameters, confirm outward shipments from queue, and control excel databases."
                : "Standard worker permissions. Limited to logging outward dispatches, managing cart lists, requesting approvals, and viewing real-time tracking dashboard entries."}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs hover:shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <UserPlus className="w-4 h-4" />
              {loading ? "Registering user..." : "Register User Credentials"}
            </button>
          </form>
        </div>

        {/* List of Registered Accounts */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs lg:col-span-2 space-y-4">
          <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold text-slate-800 tracking-wider uppercase flex items-center gap-1.5">
                <User className="w-4 h-4 text-emerald-500" />
                Registered User Database
              </h3>
              <p className="text-slate-400 text-[10px] mt-0.5">Current active accounts in the database.</p>
            </div>
            <span className="text-slate-500 font-mono text-[10px] font-bold bg-slate-100 border border-slate-200 py-1 px-2.5 rounded-lg">
              {userAccounts.length} accounts configured
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 border-b border-slate-200 font-bold uppercase text-[9px] tracking-wider">
                  <th className="px-4 py-3">Username</th>
                  <th className="px-4 py-3">Authority Level</th>
                  <th className="px-4 py-3">Password Credentials</th>
                  <th className="px-4 py-3 text-right">Action Interface</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {userAccounts.map((user) => {
                  const isSelf = user.username.toLowerCase() === loggedInUsername.toLowerCase();
                  const showPwd = revealPasswordId === user.username;

                  return (
                    <tr key={user.username} className={`hover:bg-slate-50/50 transition-colors ${isSelf ? 'bg-indigo-50/20' : ''}`}>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-800 text-sm">
                            {user.username}
                          </span>
                          {isSelf && (
                            <span className="inline-flex items-center bg-indigo-100 text-indigo-800 border border-indigo-200 text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase">
                              Self
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        {user.role === "admin" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-indigo-150 border border-indigo-200 text-indigo-800">
                            <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full shrink-0"></span>
                            Admin Account
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-slate-100 border border-slate-200 text-slate-700">
                            <span className="w-1.5 h-1.5 bg-slate-400 rounded-full shrink-0"></span>
                            Staff Worker
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-slate-600 text-xs font-semibold bg-slate-50 border border-slate-100 rounded py-0.5 px-2">
                            {showPwd ? (
                              user.password || "No Passphrase"
                            ) : (
                              "••••••••"
                            )}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleRevealPassword(user.username)}
                            className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                            title={showPwd ? "Hide password" : "Show password"}
                          >
                            {showPwd ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-medium">
                        {confirmDeleteUsername === user.username ? (
                          <div className="flex gap-1.5 justify-end items-center animate-fadeIn">
                            <span className="text-[10px] text-rose-600 font-bold uppercase tracking-widest mr-1">Confirm Delete?</span>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteUsername(null)}
                              disabled={loading}
                              className="px-2 py-1 text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg border border-slate-200 cursor-pointer"
                            >
                              No
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteClick(user.username)}
                              disabled={loading}
                              className="px-2.5 py-1 text-[10px] font-extrabold bg-rose-600 hover:bg-rose-700 text-white rounded-lg shadow-xs cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteUsername(user.username)}
                            disabled={isSelf || loading}
                            title={isSelf ? "You cannot delete your own account" : `Delete account '${user.username}'`}
                            className={`inline-flex items-center justify-center p-2 rounded-xl border transition-all ${
                              isSelf
                                ? "bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed"
                                : "bg-rose-50 hover:bg-rose-100 text-rose-600 hover:text-rose-700 border-rose-250/20 hover:border-rose-300 cursor-pointer"
                            }`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
