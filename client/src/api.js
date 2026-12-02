// Everything the app needs to talk to the server and remember who is logged in.

// Call the API. Adds the login token if we have one, sends objects as JSON,
// and throws an Error with the server's message if something went wrong.
export async function apiFetch(path, options = {}) {
  const token = localStorage.getItem("token");

  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  // Plain objects are sent as JSON. FormData (used for photo uploads)
  // is sent as it is, and the browser sets its own Content-Type.
  let body = options.body;
  if (body && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(body);
  }

  const res = await fetch(path, { ...options, headers, body });

  // Some responses (like a server crash page) aren't JSON; use {} for those.
  const data = await res.json().catch(() => ({}));

  // Our token was rejected (expired or fake): log out and go to the login page.
  // Not for /api/auth itself, where 401 just means "wrong password".
  if (res.status === 401 && token && !path.startsWith("/api/auth")) {
    logout();
    window.location.href = "/login";
  }

  if (!res.ok) {
    throw new Error(data.error || "Something went wrong");
  }
  return data;
}

// After logging in or signing up: remember the token and the user.
export function saveLogin({ token, user }) {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
}

// When the app starts: who was logged in last time? (null = nobody)
export function loadUser() {
  try {
    if (!localStorage.getItem("token")) return null;
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
}

// Forget the login.
export function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}

// Turn 18500 into "$18,500"
export function formatPrice(price) {
  return "$" + Number(price).toLocaleString("en-US");
}
