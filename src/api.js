const BASE_URL = "http://localhost:5000"; // 后端地址

// 登录
export async function login(username, password) {
  const res = await fetch(`${BASE_URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password })
  });
  return res.json();
}

// 获取tag数据
export async function getTags(token) {
  const res = await fetch(`${BASE_URL}/tags`, {
    headers: { Authorization: token }
  });
  return res.json();
}