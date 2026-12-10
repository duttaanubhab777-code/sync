// Generate username from email: "Jarvis.Dev+news@gmail.com" -> "jarvis_dev"
// Rules (matching backend): 3–20 chars, starts with lowercase English letter, only a-z 0-9 _
export const USERNAME_RE = /^[a-z][a-z0-9_]{2,19}$/;

export const usernameFromEmail = email => {
    const local = String(email || "")
        .trim()
        .toLowerCase()
        .split("@")[0]
        .split("+")[0]; // Strip Gmail +tag

    let name = local
        .replace(/[^a-z0-9_]+/g, "_") // Replace . - etc. with _
        .replace(/_+/g, "_")
        .replace(/^_+|_+$/g, "");

    if (!name) return "";
    if (!/^[a-z]/.test(name)) name = `user_${name}`; // If it starts with a digit
    name = name.slice(0, 20).replace(/_+$/g, "");
    if (name.length < 3) name = `${name}_user`.slice(0, 20); // If too short
    return name;
};
