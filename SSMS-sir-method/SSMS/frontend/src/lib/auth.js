// Login wala user browser (localStorage) mein rehta hai
export const getUser = () =>
  JSON.parse(localStorage.getItem("ssms_user"));

export const saveUser = (user, token) => {
  if (token)
    localStorage.setItem("ssms_token", token);
  localStorage.setItem(
    "ssms_user",
    JSON.stringify(user),
  );
};

export const removeUser = () => {
  localStorage.removeItem("ssms_token");
  localStorage.removeItem("ssms_user");
};

export const errorText = (err) =>
  err.response?.data?.message || err.message;
