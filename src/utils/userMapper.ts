import {Contact} from '@/types/models';
import {CONTACTS} from '@/constants/contacts';

/**
 * Returns a human-readable name for a given userId.
 * Priority: 
 * 1. Name provided in the nameMap (fetched from DB)
 * 2. Name from the hardcoded CONTACTS constant (if it's a contact_ ID)
 * 3. "You" if it matches currentUserId
 * 4. Fallback to "Unknown User"
 */
export function getUserName(
  userId: string,
  currentUserId?: string,
  nameMap?: Record<string, string>
): string {
  if (currentUserId && userId === currentUserId) return 'You';
  
  const mappedName = nameMap ? nameMap[userId] : null;
  
  // If we have a mapped name AND it's not just the ID itself
  if (mappedName && mappedName !== userId && !mappedName.startsWith('contact_')) {
    return mappedName;
  }
  
  // Fallback to CONTACTS if it's a contact ID
  if (userId.startsWith('contact_')) {
    const contact = CONTACTS.find(c => c.id === userId);
    return contact?.displayName || 'Unknown User';
  }
  
  return mappedName || 'Unknown User';
}

/**
 * Returns initials from a display name (e.g. "John Doe" -> "JD").
 */
export function getInitials(name: string): string {
  if (!name || name === 'Unknown User') return '?';
  const parts = name.split(' ').filter(p => p.length > 0);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
