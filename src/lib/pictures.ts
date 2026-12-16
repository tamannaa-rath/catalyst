// The six secret pictures a child can pick. Shared by the server (auth) and the screens.
export const PICTURES = ["star", "kite", "fish", "sun", "leaf", "ball"] as const;
export type Picture = (typeof PICTURES)[number];