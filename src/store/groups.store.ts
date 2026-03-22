import {create} from 'zustand';
import {Group, GroupMember} from '@/types/models';
import {groupRepository} from '@/database/repositories/groupRepository';
import {getDatabase} from '@/database/db';
import {generateId} from '@/utils/id';

interface GroupsState {
  groups: Group[];
  activeGroupId: string | null;
  isLoading: boolean;
  error: string | null;
}

interface GroupsActions {
  loadGroups: () => Promise<void>;
  createGroup: (
    name: string,
    icon: string,
    description: string | undefined,
    createdBy: string,
    memberIds: string[],
  ) => Promise<Group>;
  setActiveGroup: (id: string | null) => void;
  archiveGroup: (id: string) => Promise<void>;
  unarchiveGroup: (id: string) => Promise<void>;
  updateLastActivity: (groupId: string, totalSpendInBase: number) => Promise<void>;
  getMembersForGroup: (groupId: string) => Promise<GroupMember[]>;
  getMembersWithNames: (groupId: string) => Promise<(GroupMember & {displayName: string})[]>;
}

export const useGroupsStore = create<GroupsState & GroupsActions>((set, get) => ({
  groups: [],
  activeGroupId: null,
  isLoading: false,
  error: null,

  loadGroups: async () => {
    if (get().groups.length > 0) {return;}
    set({isLoading: true, error: null});
    try {
      await getDatabase(); // ensure DB ready
      const groups = await groupRepository.findAll();
      console.log('Loaded groups:', groups);
      set({groups});
    } catch (e) {
      set({error: 'Failed to load groups.'});
    } finally {
      set({isLoading: false});
    }
  },

  createGroup: async (name, icon, description, createdBy, memberIds) => {
    const now = new Date().toISOString();
    const group: Group = {
      id: generateId(),
      name,
      icon,
      description,
      createdBy,
      isArchived: false,
      totalSpend: 0,
      lastActivityAt: now,
      createdAt: now,
    };

    await groupRepository.create(group);

    // Add all members
    for (const userId of memberIds) {
      const member: GroupMember = {
        id: generateId(),
        groupId: group.id,
        userId,
        joinedAt: now,
      };
      await groupRepository.addMember(member);
    }

    set(state => ({groups: [group, ...state.groups]}));
    return group;
  },

  setActiveGroup: id => set({activeGroupId: id}),

  archiveGroup: async id => {
    await groupRepository.setArchived(id, true);
    set(state => ({
      groups: state.groups.map(g => (g.id === id ? {...g, isArchived: true} : g)),
    }));
  },

  unarchiveGroup: async id => {
    await groupRepository.setArchived(id, false);
    set(state => ({
      groups: state.groups.map(g => (g.id === id ? {...g, isArchived: false} : g)),
    }));
  },

  updateLastActivity: async (groupId, totalSpendInBase) => {
    const now = new Date().toISOString();
    await groupRepository.updateTotalSpend(groupId, totalSpendInBase);
    set(state => ({
      groups: state.groups.map(g =>
        g.id === groupId ? {...g, totalSpend: totalSpendInBase, lastActivityAt: now} : g,
      ),
    }));
  },

  getMembersForGroup: (groupId: string) => groupRepository.getMembersForGroup(groupId),
  getMembersWithNames: (groupId: string) => groupRepository.getMembersWithNames(groupId),
}));
