import "server-only";

// Hints for the seeded demo accounts only, shown on the screen where each value is typed.
// Matched by phone number, so real accounts never see one. Set DEMO_HINTS=off to hide them all.
const ON = process.env.DEMO_HINTS !== "off";

const PASSWORDS: Record<string, string> = {
  "+919988776655": "chalk2026", // Ms. Rao (seed)
  "+919123456789": "catalyst1", // Mr. Khan: the password his first login suggests
};

const PARENT_PINS: Record<string, string> = {
  "+919876543210": "1234", // Neha Sharma
};

// Children are matched by their parent's phone + name.
const CHILDREN: Record<string, Record<string, { picture: string; pin: string }>> = {
  "+919876543210": {
    Riya: { picture: "⭐ Star", pin: "1111" },
    Arjun: { picture: "🪁 Kite", pin: "2222" },
    Meera: { picture: "🐟 Fish", pin: "3333" },
  },
};

export function passwordHint(phone: string | null, name: string): string | null {
  const pw = ON && phone ? PASSWORDS[phone] : undefined;
  return pw ? `Demo password for ${name}: ${pw}` : null;
}

export function parentPinHint(parentPhone: string | null): string | null {
  const pin = ON && parentPhone ? PARENT_PINS[parentPhone] : undefined;
  return pin ? `Demo parent PIN: ${pin}` : null;
}

export function childHint(parentPhone: string | null, name: string): string | null {
  const c = ON && parentPhone ? CHILDREN[parentPhone]?.[name] : undefined;
  return c ? `Demo: ${name}'s picture is ${c.picture}, PIN ${c.pin} (unless it was changed with "Forgot?")` : null;
}
