export const valid_password = (password: string): boolean => {
  const strong_password_regex =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])[A-Za-z\d!@#$%^&*]{8,}$/;

  return strong_password_regex.test(password);
};

export const valid_email = (email: string): boolean => {
  const email_regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  return email_regex.test(email);
};
