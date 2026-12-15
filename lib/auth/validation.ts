export const passwordPattern =
  /^(?=.*[A-Za-z])(?=.*[0-9])(?=.*[!@#$%^*+=-])[A-Za-z0-9!@#$%^*+=-]{8,20}$/;
export function normalizedPhone(phone: string) {
  return /^010\d{8}$/.test(phone) ? "+82" + phone.slice(1) : "+" + phone;
}
