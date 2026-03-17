/** 8 preset avatar color options */
export const AVATAR_COLORS = [
  '#FF6B6B', // coral red
  '#4ECDC4', // teal
  '#45B7D1', // sky blue
  '#96CEB4', // sage green
  '#DDA0DD', // plum
  '#F7DC6F', // yellow
  '#FF8C69', // salmon
  '#9B59B6', // purple
] as const;

export type AvatarColor = (typeof AVATAR_COLORS)[number];
